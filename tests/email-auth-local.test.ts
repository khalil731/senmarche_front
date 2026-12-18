import { expect, it, vi } from 'vitest';

it.runIf(process.env.TEST_EMAIL_LOCAL === '1')(
  'refuse l’inscription par e-mail, valide rôles, OTP expiré/réutilisé, blocage et limite des essais',
  async () => {
    const url = new URL(process.env.DATABASE_URL!);
    expect(url.host + url.pathname).toBe('localhost:5433/sen_marche');
    const { prisma } = await import('@/lib/prisma');
    const rollback = new Error('rollback recette email');
    try {
      await expect(
        prisma.$transaction(
          async (tx) => {
            vi.doMock('@/lib/prisma', () => ({ prisma: tx }));
            const send = vi
              .fn<(email: string, code: string) => Promise<void>>()
              .mockResolvedValue(undefined);
            vi.doMock('@/features/auth/mail-otp', () => ({ envoyerCodeEmail: send }));
            vi.doMock('next/headers', () => ({
              cookies: async () => ({ set: vi.fn() }),
              headers: async () => new Headers(),
            }));
            const { auth } = await import('@/lib/auth');
            const email = 'recette-email-' + Date.now() + '@example.org';
            const request = async () => {
              await auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' } });
              return send.mock.calls.at(-1)![1];
            };
            const login = (otp: string) => auth.api.signInEmailOTP({ body: { email, otp } });
            // Adresse inconnue : rien n'est envoyé, aucun compte n'est créé.
            await auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' } });
            expect(send).not.toHaveBeenCalled();
            expect(await tx.user.findUnique({ where: { email } })).toBeNull();
            await tx.user.create({
              data: { email, phone: '+22170' + String(Date.now()).slice(-7), roles: ['CLIENT'] },
            });
            let code = await request();
            const stored = await tx.verification.findMany({
              where: { identifier: { contains: email } },
            });
            expect(stored.length).toBeGreaterThan(0);
            expect(stored.every((v) => !v.value.includes(code))).toBe(true);
            await expect(login('invalid')).rejects.toThrow();
            await login(code);
            const user = await tx.user.findUniqueOrThrow({ where: { email } });
            expect(user.roles).toEqual(['CLIENT']);
            expect(user.emailVerified).toBe(true);
            expect(user.phoneVerified).toBe(false);
            await expect(login(code)).rejects.toThrow();
            for (const role of [
              'LIVREUR',
              'AGENT',
              'GESTIONNAIRE',
              'ADMIN',
              'SUPER_ADMIN',
            ] as const) {
              await tx.user.update({ where: { id: user.id }, data: { roles: ['CLIENT', role] } });
              code = await request();
              await login(code);
              expect((await tx.user.findUniqueOrThrow({ where: { email } })).roles).toEqual([
                'CLIENT',
                role,
              ]);
            }
            code = await request();
            await tx.verification.updateMany({
              where: { identifier: { contains: email } },
              data: { expiresAt: new Date(0) },
            });
            await expect(login(code)).rejects.toThrow();
            code = await request();
            for (let i = 0; i < 3; i++) await expect(login('invalid')).rejects.toThrow();
            await expect(login(code)).rejects.toThrow();
            code = await request();
            await tx.user.update({ where: { id: user.id }, data: { isBlocked: true } });
            await expect(login(code)).rejects.toThrow();
            send.mockClear();
            await auth.api.sendVerificationOTP({ body: { email, type: 'sign-in' } });
            expect(send).not.toHaveBeenCalled();
            throw rollback;
          },
          { timeout: 30000 },
        ),
      ).rejects.toBe(rollback);
    } finally {
      vi.doUnmock('@/lib/prisma');
      vi.doUnmock('@/features/auth/mail-otp');
      vi.doUnmock('next/headers');
      await prisma.$disconnect();
    }
  },
);
