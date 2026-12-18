import { createHash, randomUUID } from 'node:crypto';
import { afterEach, expect, it, vi } from 'vitest';
import type { Prisma } from '@/generated/prisma/client';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.doUnmock('@/lib/prisma');
  vi.resetModules();
});

it.runIf(process.env.TEST_PARCOURS_LOCAL === '1').each(['WAVE', 'AGREGATEUR'] as const)(
  '%s : confirme le paiement et le remboursement avec PostgreSQL et un prestataire simulé',
  async (provider) => {
    const url = new URL(process.env.DATABASE_URL!);
    expect(url.host + url.pathname).toBe('localhost:5433/sen_marche');
    vi.stubEnv('PAYDUNYA_MODE', 'sandbox');
    vi.stubEnv('PAYMENT_AGGREGATOR', 'paydunya');
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://boutique.invalid');
    vi.stubEnv('PAYDUNYA_DISBURSE_URL', '');
    vi.stubEnv('WAVE_API_URL', 'https://wave.invalid/v1');
    for (const key of [
      'WAVE_API_KEY',
      'PAYDUNYA_MASTER_KEY',
      'PAYDUNYA_PRIVATE_KEY',
      'PAYDUNYA_TOKEN',
    ])
      vi.stubEnv(key, 'test-local');
    const transport = vi.fn<typeof fetch>().mockRejectedValue(new Error('Appel inattendu'));
    vi.stubGlobal('fetch', transport);
    const { prisma } = await import('@/lib/prisma');
    const rollback = new Error('fin de la simulation');
    try {
      await expect(
        prisma.$transaction(
          async (tx) => {
            vi.doMock('@/lib/prisma', () => ({
              prisma: new Proxy(tx, {
                get(target, key) {
                  return key === '$transaction'
                    ? (f: (t: Prisma.TransactionClient) => unknown) => f(target)
                    : Reflect.get(target, key);
                },
              }),
            }));
            const client = await tx.user.create({
              data: { roles: ['CLIENT'], phoneVerified: true, phone: '+221770000001' },
            });
            const zone = await tx.deliveryZone.findFirstOrThrow({
              where: { active: true, region: { availability: 'AVAILABLE' } },
            });
            const montantArticle = Math.max(1000, zone.minOrder);
            const address = await tx.address.create({
              data: {
                userId: client.id,
                regionId: zone.regionId,
                zoneId: zone.id,
                district: 'Test',
              },
            });
            const categorie = await tx.category.findFirstOrThrow({ where: { universe: 'MARCHE' } });
            const article = await tx.product.create({
              data: {
                slug: 'test-' + randomUUID(),
                name: 'Riz de test',
                categoryId: categorie.id,
                universe: 'MARCHE',
                saleUnit: 'kg',
                price: montantArticle,
                stock: 5,
                images: [],
              },
            });
            await tx.cart.create({
              data: {
                userId: client.id,
                items: { create: { productId: article.id, quantity: 1 } },
              },
            });
            vi.doMock('next/headers', () => ({ headers: async () => new Headers() }));
            vi.doMock('next-intl/server', () => ({ getLocale: async () => 'fr' }));
            vi.doMock('@/lib/auth', () => ({
              auth: { api: { getSession: async () => ({ user: { id: client.id } }) } },
            }));
            const { creerSessionWave, creerSessionOrangeMoney } =
              await import('@/features/paiement/actions');
            const ouvrir = provider === 'WAVE' ? creerSessionWave : creerSessionOrangeMoney;
            const reference = provider === 'WAVE' ? 'cos-testlocal' : 'testlocal';
            const checkoutUrl =
              provider === 'WAVE'
                ? 'https://pay.wave.com/test'
                : 'https://app.paydunya.com/sandbox-checkout/invoice/testlocal';
            transport.mockImplementationOnce(async (_url, options) => {
              const data = JSON.parse(String(options?.body));
              return Response.json(
                provider === 'WAVE'
                  ? {
                      id: reference,
                      amount: data.amount,
                      currency: 'XOF',
                      client_reference: data.client_reference,
                      wave_launch_url: checkoutUrl,
                    }
                  : { response_code: '00', token: reference, response_text: checkoutUrl },
              );
            });
            expect(await ouvrir(address.id, 'matin')).toEqual({ ok: true, checkoutUrl });
            expect(await ouvrir(address.id, 'matin')).toEqual({ ok: true, checkoutUrl });
            expect(transport).toHaveBeenCalledTimes(1);
            const order = await tx.order.findFirstOrThrow({ where: { customerId: client.id } });
            expect(order.total).toBe(montantArticle + zone.fee);
            expect((await tx.product.findUniqueOrThrow({ where: { id: article.id } })).stock).toBe(
              4,
            );
            const wave = await import('@/features/paiement/wave');
            const om = await import('@/features/paiement/confirmation-paydunya');
            const confirmer = () =>
              provider === 'WAVE'
                ? wave.verifierEtAppliquerSessionWave(reference)
                : om.verifierEtAppliquerFacturePayDunya(reference);
            function repondre(montant: number) {
              transport.mockResolvedValueOnce(
                Response.json(
                  provider === 'WAVE'
                    ? {
                        id: reference,
                        client_reference: order.id,
                        amount: String(montant),
                        currency: 'XOF',
                        checkout_status: 'complete',
                        payment_status: 'succeeded',
                      }
                    : {
                        response_code: '00',
                        hash: createHash('sha512').update('test-local').digest('hex'),
                        invoice: { token: reference, total_amount: montant },
                        status: 'completed',
                      },
                ),
              );
            }
            repondre(950);
            expect(await confirmer()).toBe('incoherent');
            for (let livraison = 0; livraison < 2; livraison++) {
              repondre(order.total);
              expect(await confirmer()).toBe('paye');
            }
            expect(
              await tx.orderStatusEvent.count({ where: { orderId: order.id, status: 'PAYEE' } }),
            ).toBe(1);

            const { executerRemboursement } =
              await import('@/features/paiement/remboursement-service');
            if (provider === 'WAVE')
              transport.mockResolvedValueOnce(new Response(null, { status: 200 }));
            else {
              transport.mockResolvedValueOnce(
                Response.json({ response_code: '00', disburse_token: 'jeton-local' }),
              );
              transport.mockResolvedValueOnce(Response.json({ response_code: '00' }));
              transport.mockResolvedValueOnce(Response.json({ status: 'pending' }));
            }
            const resultat = await executerRemboursement({
              orderId: order.id,
              acteurId: client.id,
              motif: 'Simulation locale',
            });
            expect(resultat).toEqual({
              ok: true,
              etat: provider === 'WAVE' ? 'rembourse' : 'en-cours',
            });
            if (provider === 'AGREGATEUR') {
              expect(
                transport.mock.calls.some(
                  ([url]) =>
                    String(url) ===
                    'https://app.paydunya.com/sandbox-api/v2/disburse/submit-invoice',
                ),
              ).toBe(true);
              expect((await tx.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe(
                'PAYEE',
              );
              const { appliquerCallbackDeboursement } =
                await import('@/features/paiement/remboursement-callback');
              transport.mockResolvedValueOnce(
                Response.json({ status: 'success' }, { status: 503 }),
              );
              expect(await appliquerCallbackDeboursement('jeton-local')).toBe('indisponible');
              transport.mockResolvedValueOnce(Response.json({ status: 'success' }));
              expect(await appliquerCallbackDeboursement('jeton-local')).toBe('traite');
              expect(await appliquerCallbackDeboursement('jeton-local')).toBe('traite');
            }
            expect((await tx.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe(
              'REMBOURSEE',
            );
            expect(
              await tx.orderStatusEvent.count({
                where: { orderId: order.id, status: 'REMBOURSEE' },
              }),
            ).toBe(1);
            expect((await tx.product.findUniqueOrThrow({ where: { id: article.id } })).stock).toBe(
              5,
            );
            throw rollback;
          },
          { timeout: 25000 },
        ),
      ).rejects.toBe(rollback);
    } finally {
      await prisma.$disconnect();
    }
  },
  30000,
);
