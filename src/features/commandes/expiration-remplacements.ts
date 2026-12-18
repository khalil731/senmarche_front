import { prisma } from '@/lib/prisma';
import { STATUTS_PROPOSABLES } from './remplacement';

export async function expirerRemplacements(id?: string) {
  const maintenant = new Date();
  const echeances = await prisma.orderItemReplacement.findMany({
    where: {
      id,
      status: 'PROPOSE',
      expiresAt: { lte: maintenant },
      orderItem: { order: { status: { in: [...STATUTS_PROPOSABLES] } } },
    },
    select: { id: true, orderItemId: true, proposedById: true },
    orderBy: { expiresAt: 'asc' },
    take: 100,
  });
  let total = 0;
  for (const p of echeances) {
    total += await prisma.$transaction(async (tx) => {
      const maj = await tx.orderItemReplacement.updateMany({
        where: {
          id: p.id,
          status: 'PROPOSE',
          orderItem: { order: { status: { in: [...STATUTS_PROPOSABLES] } } },
        },
        data: { status: 'EXPIRE', decidedAt: maintenant },
      });
      if (!maj.count) return 0;
      const ligne = await tx.orderItem.update({
        where: { id: p.orderItemId },
        data: { removedAt: maintenant },
      });
      if (p.proposedById)
        await tx.auditLog.create({
          data: {
            userId: p.proposedById,
            action: 'REMPLACEMENT_EXPIRE',
            entity: 'OrderItem',
            entityId: ligne.id,
            diff: {
              automatique: true,
              commande: ligne.orderId,
              ecartBrut: ligne.quantity * ligne.unitPrice,
            },
          },
        });
      return 1;
    });
  }
  return total;
}
