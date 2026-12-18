/**
 * Donne le rôle SUPER_ADMIN à un numéro de téléphone — à lancer une fois,
 * à la main, sur une base neuve (préproduction, production).
 *
 *   pnpm admin:premier +221770000001 Awa
 *
 * Pourquoi un script : les comptes du personnel sont créés depuis
 * `/admin/utilisateurs`… par un super administrateur. Sur une base vide il
 * n'y en a aucun, et les boutons « comptes de test » n'existent qu'en local.
 *
 * Le script n'écrit aucun mot de passe et n'envoie rien : la personne se
 * connecte ensuite par code SMS (ou par un code de `RECETTE_CODES` tant que
 * les SMS ne partent pas). Si le compte existe déjà, il garde ses rôles et
 * reçoit en plus SUPER_ADMIN ; un compte bloqué est refusé.
 */
import 'dotenv/config';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client';
import { emailFacultatifSchema, emailTechniquePour } from '../src/features/auth/email';

const [telephone, prenom, email] = process.argv.slice(2);

if (!telephone || !/^\+221\d{9}$/.test(telephone)) {
  console.error('Usage : pnpm admin:premier +221XXXXXXXXX [Prénom] [email]');
  process.exit(1);
}

if (email && !emailFacultatifSchema.safeParse(email).success) {
  console.error('Adresse e-mail invalide');
  process.exit(1);
}
const adresse = email?.trim().toLowerCase();

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

async function principal(numero: string) {
  const existant = await prisma.user.findUnique({
    where: { phone: numero },
    select: { id: true, roles: true, isBlocked: true },
  });

  if (existant?.isBlocked) {
    throw new Error('Ce compte est bloqué : débloque-le avant de lui donner des droits.');
  }

  const compte = existant
    ? await prisma.user.update({
        where: { id: existant.id },
        data: {
          roles: [...new Set([...existant.roles, 'CLIENT', 'SUPER_ADMIN'] as const)],
          ...(adresse ? { email: adresse, emailVerified: false } : {}),
        },
        select: { id: true, roles: true },
      })
    : await prisma.user.create({
        data: {
          phone: numero,
          phoneVerified: false,
          email: adresse || emailTechniquePour(numero),
          emailVerified: false,
          firstName: prenom?.trim() || null,
          name: prenom?.trim() || '',
          roles: ['CLIENT', 'SUPER_ADMIN'],
        },
        select: { id: true, roles: true },
      });

  await prisma.auditLog.create({
    data: {
      userId: compte.id,
      action: 'COMPTE_CREE',
      entity: 'User',
      entityId: compte.id,
      diff: { roles: compte.roles, telephone: numero, origine: 'script premier-admin' },
    },
  });

  console.log(`✓ ${numero} : ${compte.roles.join(', ')}`);
}

principal(telephone)
  .catch((erreur: unknown) => {
    console.error(erreur instanceof Error ? erreur.message : erreur);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
