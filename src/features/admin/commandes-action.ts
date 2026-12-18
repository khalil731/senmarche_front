'use server';

import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import { ROLES_ADMIN } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { transitionnerCommande } from '@/features/commandes/transitions';
import { prisma } from '@/lib/prisma';

/**
 * Décisions de l'équipe sur une commande (tâche 3.3).
 *
 * Chaque action revérifie le rôle (règle n° 4) : le layout du dashboard ne
 * protège que l'affichage. Le changement de statut passe par la machine à états
 * — aucune action n'écrit `status` directement.
 */

const schemaStatut = z.object({
  orderId: z.string().min(1).max(64),
  statut: z.enum(['EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE', 'ANNULEE']),
  note: z.string().trim().max(500).optional(),
});

const schemaLivreur = z.object({
  orderId: z.string().min(1).max(64),
  /** Chaîne vide = retirer l'affectation. */
  courierId: z.string().max(64),
});

export type ReponseAdminCommande = { success: true } | { success: false; reason: string };

export async function changerStatutCommande(input: unknown): Promise<ReponseAdminCommande> {
  const saisie = schemaStatut.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_ADMIN,'statut');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const resultat = await transitionnerCommande(
    saisie.data.orderId,
    role.acteur.id,
    saisie.data.statut,
    saisie.data.note,
  );
  if (resultat !== 'ok') return { success: false, reason: resultat };

  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'STATUT_COMMANDE',
      entity: 'Order',
      entityId: saisie.data.orderId,
      diff: { statut: saisie.data.statut, note: saisie.data.note ?? null },
    },
  });

  revalidatePath('/[locale]/admin/commandes', 'page');
  revalidatePath('/[locale]/admin/commandes/[id]', 'page');
  return { success: true };
}

/**
 * Affecte ou retire un livreur.
 *
 * Le rôle `LIVREUR` est vérifié en base : on n'affecte pas une tournée à un
 * compte qui n'est pas livreur, même si l'identifiant arrive du formulaire.
 */
export async function affecterLivreur(input: unknown): Promise<ReponseAdminCommande> {
  const saisie = schemaLivreur.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_ADMIN,'affecter');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const courierId = saisie.data.courierId || null;
  if (courierId) {
    const livreur = await prisma.user.findFirst({
      where: { id: courierId, roles: { has: 'LIVREUR' }, isBlocked: false },
      select: { id: true },
    });
    if (!livreur) return { success: false, reason: 'livreur-invalide' };
  }

  const commande = await prisma.order.findUnique({
    where: { id: saisie.data.orderId },
    select: { status: true },
  });
  if (!commande) return { success: false, reason: 'introuvable' };
  // Après la livraison, l'affectation est de l'histoire : on n'y touche plus.
  if (['LIVREE', 'ANNULEE', 'REMBOURSEE'].includes(commande.status)) {
    return { success: false, reason: 'commande-close' };
  }

  await prisma.order.update({
    where: { id: saisie.data.orderId },
    data: { courierId },
  });
  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'AFFECTATION_LIVREUR',
      entity: 'Order',
      entityId: saisie.data.orderId,
      diff: { courierId },
    },
  });

  revalidatePath('/[locale]/admin/commandes/[id]', 'page');
  return { success: true };
}
