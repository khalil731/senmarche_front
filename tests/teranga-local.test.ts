import { expect, it, vi } from 'vitest';
import type { Prisma } from '@/generated/prisma/client';
import { publicProductWhere } from '@/features/catalog/visibility';
import { crediterPointsLivraison } from '@/features/fidelite/credit';
import { rattacherParrain } from '@/features/fidelite/parrainage';

it.runIf(process.env.TEST_TERANGA_LOCAL === '1')(
  'crédite une fois le parrain et le premier avis sur un produit livré',
  async () => {
    const url = new URL(process.env.DATABASE_URL!);
    expect(url.host + url.pathname).toBe('localhost:5433/sen_marche');
    const { prisma } = await import('@/lib/prisma');
    const fin = new Error('rollback');
    try {
      await prisma.$transaction(
        async (tx) => {
          const parrain = await tx.user.create({ data: { name: 'Test parrain' } });
          const client = await tx.user.create({ data: { name: 'Test client' } });
          expect(await rattacherParrain(tx, client.id, client.referralCode)).toBe(false);
          expect(await rattacherParrain(tx, client.id, parrain.referralCode)).toBe(true);
          expect(await rattacherParrain(tx, parrain.id, client.referralCode)).toBe(false);
          expect(await rattacherParrain(tx, client.id, parrain.referralCode)).toBe(false);
          const region = await tx.region.findFirstOrThrow();
          const adresse = await tx.address.create({
            data: { userId: client.id, regionId: region.id, district: 'Test' },
          });
          const produit = await tx.product.findFirstOrThrow({ where: publicProductWhere() });
          const avis = { productId: produit.id, rating: 4 };
          vi.doMock('@/lib/prisma', () => ({
            prisma: {
              user: tx.user,
              product: tx.product,
              orderItem: tx.orderItem,
              review: tx.review,
              $transaction: (fn: (t: Prisma.TransactionClient) => Promise<void>) => fn(tx),
            },
          }));
          vi.doMock('next/cache', () => ({ revalidatePath: vi.fn() }));
          vi.doMock('next/headers', () => ({ headers: async () => new Headers() }));
          vi.doMock('@/lib/auth', () => ({
            auth: { api: { getSession: async () => ({ user: client }) } },
          }));
          const { deposerAvis } = await import('@/features/catalog/avis-action');
          expect((await deposerAvis(avis)).success).toBe(false);
          for (const i of [1, 2]) {
            const commande = await tx.order.create({
              data: {
                number: client.id + i,
                customerId: client.id,
                addressId: adresse.id,
                status: 'LIVREE',
                subtotal: 10000,
                total: 10500,
                deliveryFee: 500,
                deliveryCode: '1234',
                expiresAt: new Date(),
                items: {
                  create: {
                    productId: produit.id,
                    name: produit.name,
                    unitPrice: 10000,
                    quantity: 1,
                  },
                },
              },
            });
            expect(await crediterPointsLivraison(tx, commande.id)).toBe(i === 1 ? 150 : 100);
            expect(await crediterPointsLivraison(tx, commande.id)).toBe(0);
          }
          expect((await deposerAvis(avis)).success).toBe(true);
          expect((await deposerAvis({ ...avis, rating: 5 })).success).toBe(true);
          for (const [userId, balance] of [
            [client.id, 260],
            [parrain.id, 100],
          ] as const) {
            expect(await tx.loyaltyAccount.findUnique({ where: { userId } })).toMatchObject({
              balance,
              points12m: balance,
            });
          }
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
