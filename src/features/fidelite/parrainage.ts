import type { Prisma } from '@/generated/prisma/client';
import { verrouillerClient } from './credit';

export const eligible = {
  isBlocked: false,
  referredById: null,
  orders: { none: { status: 'LIVREE' as const } },
  OR: [{ loyalty: null }, { loyalty: { is: { transactions: { none: { reason: 'COMMANDE' } } } } }],
};

export async function rattacherParrain(tx: Prisma.TransactionClient, userId: string, code: string) {
  await verrouillerClient(tx, userId);
  const parrain = await tx.user.findUnique({
    where: { referralCode: code, isBlocked: false },
    select: { id: true },
  });
  if (!parrain || parrain.id === userId) return false;
  // Une chaîne de parrainages ne doit pas revenir au filleul.
  const cycle = await tx.$queryRaw<{ id: string }[]>`WITH RECURSIVE chaine AS (
 SELECT id,"referredById" FROM "User" WHERE id=${parrain.id}
 UNION SELECT u.id,u."referredById" FROM "User" u JOIN chaine c ON u.id=c."referredById"
 ) SELECT id FROM chaine WHERE id=${userId}`;
  if (cycle.length) return false;
  const resultat = await tx.user.updateMany({
    where: { id: userId, ...eligible },
    data: { referredById: parrain.id },
  });
  return resultat.count === 1;
}
