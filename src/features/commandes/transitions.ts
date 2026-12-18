import { affectation } from '../admin/profils';
import type { OrderStatus, Prisma } from '@/generated/prisma/client';

import { ROLES_ADMIN, aLeRole } from '@/features/auth/roles';
import { crediterPointsLivraison } from '@/features/fidelite/credit';
import { doitReapprovisionner } from '@/features/paiement/remboursement';
import { prisma } from '@/lib/prisma';

/**
 * Chemins autorisés d'un statut à l'autre.
 *
 * Exporté pour que le dashboard propose **exactement** les boutons que le
 * serveur accepterait : une action grisée ici n'est pas une question de goût,
 * c'est la machine à états.
 */
export const TRANSITIONS_COMMANDE: Partial<Record<OrderStatus, readonly OrderStatus[]>> = {
  EN_ATTENTE_PAIEMENT: ['ANNULEE'],
  PAYEE: ['EN_PREPARATION', 'REMBOURSEE'],
  EN_PREPARATION: ['EN_LIVRAISON', 'REMBOURSEE'],
  EN_LIVRAISON: ['LIVREE', 'REMBOURSEE'],
  LIVREE: ['REMBOURSEE'],
};

export type ResultatTransition =
  'ok' | 'introuvable' | 'interdit' | 'transition-invalide' | 'paiement-non-rembourse';

/** Transitions opérationnelles réservées à l'équipe, avec vérification optimiste d'état. */
export async function transitionnerCommande(
  orderId: string,
  actorId: string,
  nextStatus: OrderStatus,
  note?: string,
): Promise<ResultatTransition> {
  const acteur = await prisma.user.findUnique({
    where: { id: actorId },
    select: { roles: true, isBlocked: true },
  });
  // L'acteur est passé en paramètre (une tâche planifiée n'a pas de session) :
  // les rôles sont donc relus ici, mais la liste vient de `roles.ts` (règle n° 4).
  if (!acteur || acteur.isBlocked) return 'interdit';
  if (
    !aLeRole(acteur.roles, ROLES_ADMIN) &&
    !(acteur.roles.includes('AGENT') && (await affectation(actorId))?.actions.includes('statut'))
  )
    return 'interdit';

  return appliquerTransitionCommande(orderId, nextStatus, { byUserId: actorId, note });
}

/**
 * Même transition, **sans** contrôle de rôle (tâches 3.19 et 3.22).
 *
 * À n'appeler que depuis un chemin qui a déjà vérifié qui agit : une Server
 * Action d'équipe (via `transitionnerCommande`), ou une action client qui a
 * prouvé que la commande lui appartient — un client peut faire passer *sa*
 * commande à `REMBOURSEE` en l'annulant, jamais celle d'un autre.
 *
 * `byUserId` garde la trace de l'auteur réel dans l'historique, client compris.
 */
export async function appliquerTransitionCommande(
  orderId: string,
  nextStatus: OrderStatus,
  options: { byUserId?: string | null; note?: string } = {},
): Promise<ResultatTransition> {
  return prisma.$transaction((tx) => transitionDansTransaction(tx, orderId, nextStatus, options));
}

export async function transitionDansTransaction(
  tx: Prisma.TransactionClient,
  orderId: string,
  nextStatus: OrderStatus,
  options: { byUserId?: string | null; note?: string },
): Promise<ResultatTransition> {
  const actorId = options.byUserId ?? null;
  const note = options.note;
  await tx.$queryRaw`SELECT id FROM "Order" WHERE id=${orderId} FOR UPDATE`;
  if (nextStatus === 'EN_LIVRAISON') {
    const attente = await tx.orderItemReplacement.findFirst({
      where: { status: 'PROPOSE', orderItem: { orderId } },
    });
    const article = await tx.orderItem.findFirst({ where: { orderId, removedAt: null } });
    if (attente || !article) return 'transition-invalide';
  }
  const commande = await tx.order.findUnique({
    where: { id: orderId },
    select: {
      status: true,
      payments: { select: { status: true } },
      items: { where: { removedAt: null }, select: { productId: true, quantity: true } },
    },
  });
  if (!commande) return 'introuvable';
  if (!TRANSITIONS_COMMANDE[commande.status]?.includes(nextStatus)) return 'transition-invalide';
  if (
    nextStatus === 'ANNULEE' &&
    commande.payments.some((paiement) => paiement.status === 'SUCCES')
  ) {
    return 'paiement-non-rembourse';
  }
  if (
    nextStatus === 'REMBOURSEE' &&
    (!commande.payments.some((paiement) => paiement.status === 'REMBOURSE') ||
      commande.payments.some((paiement) => paiement.status === 'SUCCES'))
  )
    return 'paiement-non-rembourse';

  if (nextStatus === 'ANNULEE') {
    await tx.payment.updateMany({
      where: { orderId, status: 'INITIE' },
      data: { status: 'EXPIRE' },
    });
  }
  const maj = await tx.order.updateMany({
    where: { id: orderId, status: commande.status },
    data: { status: nextStatus },
  });
  if (!maj.count) return 'transition-invalide';
  // La marchandise revient en stock quand elle n'est jamais partie : commande
  // annulée, ou remboursée avant l'expédition (annulation sous 10 minutes,
  // rupture constatée en préparation). Après EN_LIVRAISON, elle est dehors :
  // un remboursement ne la fait pas réapparaître.
  if (
    nextStatus === 'ANNULEE' ||
    (nextStatus === 'REMBOURSEE' && doitReapprovisionner(commande.status))
  ) {
    for (const item of commande.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }
  }
  // Teranga Points : crédités dans la même transaction que la livraison
  // (tâche 3.7). Si l'écriture des points échoue, la commande ne passe pas
  // `LIVREE` — mieux vaut rejouer que devoir les recréditer à la main.
  if (nextStatus === 'LIVREE') await crediterPointsLivraison(tx, orderId);

  await tx.orderStatusEvent.create({
    data: {
      orderId,
      status: nextStatus,
      byUserId: actorId,
      note: note?.trim().slice(0, 500) || null,
    },
  });
  return 'ok';
}
