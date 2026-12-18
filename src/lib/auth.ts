import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { nextCookies } from 'better-auth/next-js';
import { emailOTP, phoneNumber, testUtils } from 'better-auth/plugins';

import { otp, site } from '@/config/site';
import { telephoneSenegalSchema } from '@/features/auth/phone';
import { codeRecette } from '@/features/auth/recette';
import { envoyerCodeEmail } from '@/features/auth/mail-otp';
import { prisma } from '@/lib/prisma';
import { envoyerCodeSmsSenMarche } from '@/lib/sms-orange';

const identifiantsGoogle = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET;
const origine = new URL(site.url).origin;

/** Better Auth : OTP téléphone principal, connexion Google facultative. */
export const auth = betterAuth({
  appName: site.nom,
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [origine],
  database: prismaAdapter(prisma, { provider: 'postgresql' }),
  databaseHooks: {
    session: {
      create: {
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { isBlocked: true },
          });
          if (!user || user.isBlocked) return false;
          return { data: session };
        },
      },
    },
  },
  emailAndPassword: { enabled: false },
  socialProviders: identifiantsGoogle
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
        },
      }
    : {},
  user: {
    fields: { name: 'name' },
    additionalFields: {
      firstName: { type: 'string', required: false, input: false, returned: true },
      gender: { type: ['F', 'M', 'X'], required: false, defaultValue: 'X', input: false },
      locale: { type: ['fr', 'en'], required: false, defaultValue: 'fr', input: false },
    },
  },
  rateLimit: {
    enabled: true,
    storage: 'database',
    window: 60,
    max: 20,
    customRules: {
      '/phone-number/send-otp': { window: 600, max: 3 },
      '/email-otp/send-verification-otp': { window: 600, max: 3 },
      '/sign-in/email-otp': { window: 600, max: 10 },
    },
  },
  plugins: [
    ...(process.env.NODE_ENV === 'development' && process.env.SENMARCHE_DEMO === '1'
      ? [testUtils()]
      : []),
    emailOTP({
      otpLength: otp.longueurCode,
      expiresIn: otp.validiteMinutes * 60,
      allowedAttempts: 3,
      storeOTP: 'hashed',
      rateLimit: { window: 600, max: 3 },
      // On n'ouvre pas de compte par e-mail : on entre dans Sen Marché par
      // son téléphone. L'e-mail ne sert qu'aux comptes qui en portent déjà
      // un (personnel créé par le super administrateur, client qui l'a
      // déclaré). Une adresse inconnue ne reçoit rien, sans le dire.
      disableSignUp: true,
      async sendVerificationOTP({ email, otp: code, type }) {
        if (type !== 'sign-in') throw new Error('Opération indisponible');
        // Les comptes bloqués et les adresses techniques ne reçoivent rien.
        if (email.toLowerCase().endsWith('.invalid')) return;
        const user = await prisma.user.findUnique({
          where: { email },
          select: { isBlocked: true },
        });
        if (user?.isBlocked) return;
        await envoyerCodeEmail(email, code);
      },
    }),
    phoneNumber({
      otpLength: otp.longueurCode,
      expiresIn: otp.validiteMinutes * 60,
      allowedAttempts: otp.maxSmsParFenetre,
      requireVerification: true,
      phoneNumberValidator: (numero) => telephoneSenegalSchema.safeParse(numero).success,
      signUpOnVerification: {
        getTempEmail: (numero) => `${numero.replace(/\D/g, '')}@phone.senmarche.invalid`,
        getTempName: () => 'Client Sen Marché',
      },
      schema: {
        user: { fields: { phoneNumber: 'phone', phoneNumberVerified: 'phoneVerified' } },
      },
      sendOTP: async ({ phoneNumber: numero, code }) => {
        const maintenant = new Date();
        const fenetreMs = otp.fenetreMinutes * 60_000;
        const windowStart = new Date(Math.floor(maintenant.getTime() / fenetreMs) * fenetreMs);
        const limite = await prisma.phoneOtpRateLimit.upsert({
          where: { phone_windowStart: { phone: numero, windowStart } },
          create: { phone: numero, windowStart, count: 1 },
          update: { count: { increment: 1 } },
          select: { count: true },
        });
        if (limite.count > otp.maxSmsParFenetre) {
          throw new Error('Limite de demandes de code atteinte. Réessaie plus tard.');
        }
        await prisma.phoneOtpRateLimit.deleteMany({
          where: {
            phone: numero,
            windowStart: { lt: new Date(windowStart.getTime() - fenetreMs) },
          },
        });
        // Numéro de recette (RECETTE_CODES) : pas de SMS, le code attendu
        // devient le code fixe. Expiration et nombre d'essais restent ceux
        // de Better Auth. Voir features/auth/recette.ts.
        const fixe = codeRecette(numero);
        if (fixe) {
          await prisma.verification.updateMany({
            where: { identifier: `phone-number-otp-${numero}` },
            data: { value: `${fixe}:0` },
          });
          return;
        }
        await envoyerCodeSmsSenMarche(numero, code);
      },
    }),
    nextCookies(),
  ],
});
