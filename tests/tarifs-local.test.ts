import { expect, it, vi } from 'vitest';
import type { Prisma } from '@/generated/prisma/client';

// Exécution volontaire sur la base de démonstration, sans conservation des écritures.
it.runIf(process.env.TEST_TARIFS_LOCAL === '1')(
  'modifie les tarifs et journalise dans PostgreSQL',
  async () => {
    const url = new URL(process.env.DATABASE_URL!);
    expect(url.host + url.pathname).toBe('localhost:5433/sen_marche');
    const { prisma } = await import('@/lib/prisma');
    const fin = new Error('rollback');
    try {
      await prisma.$transaction(
        async (tx) => {
          vi.doMock('@/lib/prisma', () => ({
            prisma: {
              $transaction: (fn: (t: Prisma.TransactionClient) => Promise<void>) => fn(tx),
            },
          }));
          vi.doMock('next/cache', () => ({ revalidatePath: vi.fn() }));
          vi.doMock('@/features/auth/roles-serveur', () => ({
            verifierRole: async () => ({ autorise: true, acteur: { id: 'demo-admin' } }),
          }));
          const { modifierTarifs } = await import('@/features/admin/tarifs-action');
          const p = await tx.product.findFirstOrThrow({
            where: { price: { gt: 1 }, flashSales: { none: {} } },
          });
          const prix = Math.max(p.price, p.costPrice ?? 0) + 10;
          const lot = { type: 'lot', lignes: [{ id: p.id, ancien: p.price, prix }] };
          expect(await modifierTarifs(lot)).toBe(true);
          expect(await modifierTarifs(lot)).toBe(false);
          const flash = {
            type: 'flash',
            titre: 'Test local',
            debut: new Date(),
            fin: new Date(Date.now() + 60000),
            lignes: [{ id: p.id, prix: prix - 1 }],
          };
          expect(await modifierTarifs(flash)).toBe(true);
          expect(await modifierTarifs(flash)).toBe(false);
          const item = await tx.flashSaleItem.findFirstOrThrow({ where: { productId: p.id } });
          expect(
            await modifierTarifs({
              ...flash,
              id: item.flashSaleId,
              lignes: [{ id: p.id, prix: prix - 2 }],
            }),
          ).toBe(true);
          expect(await tx.auditLog.count({ where: { entityId: item.flashSaleId } })).toBe(2);
          throw fin;
        },
        { isolationLevel: 'Serializable', timeout: 10000 },
      );
    } catch (e) {
      if (e !== fin) throw e;
    } finally {
      await prisma.$disconnect();
    }
  },
);
