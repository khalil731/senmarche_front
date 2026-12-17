'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';

import {
  decisionRemplacementSchema,
  DELAI_REPONSE_REMPLACEMENT_MINUTES,
  fenetreReponse,
  propositionPossible,
  propositionRecevable,
  propositionRemplacementSchema,
} from '@/features/commandes/remplacement';
import { ROLES_CATALOGUE } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export type ReponseProposition = { success: true; id: string } | { success: false; reason: string };
export type ReponseDecision = { success: true } | { success: false; reason: string };

/**
 * Le préparateur propose un remplacement (tâche 3.20).
 *
 * Le prix et le moyen de paiement de la commande décident de ce qui est
 * proposable — voir `propositionRecevable()`. Une seule proposition en attente
 * par ligne : sinon le client reçoit deux demandes contradictoires.
 */
export async function proposerRemplacement(input: unknown): Promise<ReponseProposition> {
  const saisie = propositionRemplacementSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_CATALOGUE);
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const ligne = await prisma.orderItem.findUnique({
    where: { id: saisie.data.orderItemId },
    select: {
      id: true,
      unitPrice: true,
      removedAt: true,
      order: {
        select: {
          id: true,
          status: true,
          payments: {
            where: { status: 'SUCCES' },
            select: { provider: true },
            take: 1,
          },
        },
      },
      replacements: { where: { status: 'PROPOSE' }, select: { id: true }, take: 1 },
    },
  });
  if (!ligne || ligne.removedAt) return { success: false, reason: 'introuvable' };
  if (!propositionPossible(ligne.order.status)) return { success: false, reason: 'etat' };
  if (ligne.replacements.length) return { success: false, reason: 'deja-proposee' };

  const provider = ligne.order.payments[0]?.provider;
  if (!provider) return { success: false, reason: 'non-paye' };

  const refus = propositionRecevable(provider, ligne.unitPrice, saisie.data.unitPrice);
  if (refus) return { success: false, reason: refus };

  if (saisie.data.productId) {
    const produit = await prisma.product.findUnique({
      where: { id: saisie.data.productId },
      select: { id: true },
    });
    if (!produit) return { success: false, reason: 'produit-inconnu' };
  }

  const proposition = await prisma.orderItemReplacement.create({
    data: {
      orderItemId: ligne.id,
      productId: saisie.data.productId,
      name: saisie.data.name,
      unitPrice: saisie.data.unitPrice,
      reason: saisie.data.reason,
      proposedById: role.acteur.id,
      expiresAt: new Date(Date.now() + DELAI_REPONSE_REMPLACEMENT_MINUTES * 60_000),
    },
    select: { id: true },
  });

  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'REMPLACEMENT_PROPOSE',
      entity: 'OrderItem',
      entityId: ligne.id,
      diff: { nom: saisie.data.name, prix: saisie.data.unitPrice, motif: saisie.data.reason },
    },
  });

  revalidatePath('/[locale]/admin/commandes/[id]', 'page');
  return { success: true, id: proposition.id };
}

/**
 * Le client accepte ou refuse (tâche 3.20).
 *
 * Accepté : la ligne prend le nom et le prix proposés — à prix égal, rien ne
 * bouge côté argent ; moins cher, la différence est rendue par le
 * gestionnaire (Wave ne le permet pas, d'où le filtre à la proposition).
 * Refusé : la ligne est retirée de la commande et le gestionnaire voit la
 * demande de geste dans le journal. Rien n'est remboursé automatiquement : le
 * remboursement partiel n'existe pas chez tous les prestataires, et un
 * remboursement silencieux serait pire qu'un appel.
 */
export async function repondreRemplacement(input: unknown): Promise<ReponseDecision> {
  const saisie = decisionRemplacementSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, reason: 'non-connecte' };

  const proposition = await prisma.orderItemReplacement.findFirst({
    where: {
      id: saisie.data.replacementId,
      status: 'PROPOSE',
      orderItem: { order: { customerId: session.user.id } },
    },
    select: {
      id: true,
      name: true,
      unitPrice: true,
      productId: true,
      createdAt: true,
      orderItem: { select: { id: true, quantity: true, order: { select: { id: true } } } },
    },
  });
  if (!proposition) return { success: false, reason: 'introuvable' };

  if (!fenetreReponse(proposition.createdAt).ouverte) {
    await prisma.orderItemReplacement.updateMany({
      where: { id: proposition.id, status: 'PROPOSE' },
      data: { status: 'EXPIRE', decidedAt: new Date() },
    });
    return { success: false, reason: 'delai-depasse' };
  }

  const decide = await prisma.orderItemReplacement.updateMany({
    where: { id: proposition.id, status: 'PROPOSE' },
    data: {
      status: saisie.data.accepte ? 'ACCEPTE' : 'REFUSE',
      decidedAt: new Date(),
    },
  });
  if (decide.count !== 1) return { success: false, reason: 'introuvable' };

  await prisma.$transaction(async (tx) => {
    if (saisie.data.accepte) {
      await tx.orderItem.update({
        where: { id: proposition.orderItem.id },
        data: {
          name: proposition.name,
          unitPrice: proposition.unitPrice,
          ...(proposition.productId ? { productId: proposition.productId } : {}),
        },
      });
    } else {
      await tx.orderItem.update({
        where: { id: proposition.orderItem.id },
        data: { removedAt: new Date() },
      });
    }
    await tx.auditLog.create({
      data: {
        userId: session.user.id,
        action: saisie.data.accepte ? 'REMPLACEMENT_ACCEPTE' : 'REMPLACEMENT_REFUSE',
        entity: 'OrderItem',
        entityId: proposition.orderItem.id,
        diff: { nom: proposition.name, prix: proposition.unitPrice },
      },
    });
  });

  revalidatePath('/[locale]/commande/[number]/suivi', 'page');
  return { success: true };
}
