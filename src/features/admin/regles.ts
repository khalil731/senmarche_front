import { z } from 'zod';
import type { Prisma } from '@/generated/prisma/client';
import { fidelite } from '@/config/site';
export const schemaRegles = z.object({
  fcfaParPoint: z.coerce.number().int().min(1).max(1000000),
  bonusPremiereCommande: z.coerce.number().int().min(0).max(10000),
  bonusAvis: z.coerce.number().int().min(0).max(10000),
  bonusParrainage: z.coerce.number().int().min(0).max(10000),
});
export async function regles(tx: Pick<Prisma.TransactionClient, 'setting'>) {
  const row = await tx.setting.findUnique({ where: { key: 'fidelite:regles' } });
  return { ...fidelite, ...(row ? schemaRegles.parse(row.value) : {}) };
}
