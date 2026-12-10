import type { OrderStatus } from '@/generated/prisma/client';

import { prisma } from '@/lib/prisma';

const transitions: Partial<Record<OrderStatus, readonly OrderStatus[]>> = {
  EN_ATTENTE_PAIEMENT: ['ANNULEE'],
  PAYEE: ['EN_PREPARATION', 'REMBOURSEE'],
  EN_PREPARATION: ['EN_LIVRAISON', 'REMBOURSEE'],
  EN_LIVRAISON: ['LIVREE', 'REMBOURSEE'],
  LIVREE: ['REMBOURSEE'],
};

/** Transitions opérationnelles réservées à l'équipe, avec vérification optimiste d'état. */
export async function transitionnerCommande(
  orderId: string,
  actorId: string,
  nextStatus: OrderStatus,
  note?: string,
): Promise<'ok' | 'introuvable' | 'interdit' | 'transition-invalide' | 'paiement-non-rembourse'> {
  const acteur = await prisma.user.findUnique({
    where: { id: actorId },
    select: { roles: true, isBlocked: true },
  });
  if (
    !acteur ||
    acteur.isBlocked ||
    !acteur.roles.some((role) => ['GESTIONNAIRE', 'ADMIN', 'SUPER_ADMIN'].includes(role))
  )
    return 'interdit';

  return prisma.$transaction(async (tx) => {
    const commande = await tx.order.findUnique({
      where: { id: orderId },
      select: {
        status: true,
        payments: { select: { status: true } },
        items: { select: { productId: true, quantity: true } },
      },
    });
    if (!commande) return 'introuvable';
    if (!transitions[commande.status]?.includes(nextStatus)) return 'transition-invalide';
    if (
      nextStatus === 'ANNULEE' &&
      commande.payments.some((paiement) => paiement.status === 'SUCCES')
    ) {
      return 'paiement-non-rembourse';
    }
    if (
      nextStatus === 'REMBOURSEE' &&
      (!commande.payments.length ||
        commande.payments.some((paiement) => paiement.status !== 'REMBOURSE'))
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
    if (nextStatus === 'ANNULEE') {
      for (const item of commande.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
    await tx.orderStatusEvent.create({
      data: {
        orderId,
        status: nextStatus,
        byUserId: actorId,
        note: note?.trim().slice(0, 500) || null,
      },
    });
    return 'ok';
  });
}
