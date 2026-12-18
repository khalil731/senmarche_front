import { expect, it, vi } from 'vitest';

it.runIf(process.env.TEST_PARCOURS_LOCAL === '1')(
  'inscrit un client par téléphone avec un SMS simulé',
  async () => {
    const url = new URL(process.env.DATABASE_URL!);
    expect(url.host + url.pathname).toBe('localhost:5433/sen_marche');
    const { prisma } = await import('@/lib/prisma');
    const fin = new Error('annulation du test');
    try {
      await expect(
        prisma.$transaction(
          async (tx) => {
            vi.doMock('@/lib/prisma', () => ({ prisma: tx }));
            const envoyer = vi
              .fn<(numero: string, code: string) => Promise<void>>()
              .mockResolvedValue(undefined);
            vi.doMock('@/lib/sms-orange', () => ({ envoyerCodeSmsSenMarche: envoyer }));
            vi.doMock('next/headers', () => ({
              cookies: async () => ({ set: vi.fn() }),
              headers: async () => new Headers(),
            }));
            const { auth } = await import('@/lib/auth');
            const phoneNumber = '+221770000089';
            expect(await tx.user.count({ where: { phone: phoneNumber } })).toBe(0);
            await auth.api.sendPhoneNumberOTP({ body: { phoneNumber } });
            expect(envoyer).toHaveBeenCalledTimes(1);
            const [[destinataire, code]] = envoyer.mock.calls;
            expect(destinataire).toBe(phoneNumber);
            const faux = code.replace(/^./, code[0] === '0' ? '1' : '0');
            await expect(
              auth.api.verifyPhoneNumber({ body: { phoneNumber, code: faux } }),
            ).rejects.toThrow();
            await auth.api.verifyPhoneNumber({ body: { phoneNumber, code } });
            const user = await tx.user.findUniqueOrThrow({ where: { phone: phoneNumber } });
            expect(user.roles).toEqual(['CLIENT']);
            expect(user.phoneVerified).toBe(true);
            expect(await tx.session.count({ where: { userId: user.id } })).toBe(1);
            throw fin;
          },
          { timeout: 20000 },
        ),
      ).rejects.toBe(fin);
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/lib/sms-orange');
      vi.doUnmock('next/headers');
      await prisma.$disconnect();
    }
  },
);
