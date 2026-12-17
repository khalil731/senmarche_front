'use server';

import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import {
  ROLES_ATTRIBUABLES,
  blocageAutorise,
  changementRolesAutorise,
} from '@/features/admin/roles-attribution';
import { emailFacultatifSchema, emailTechniquePour } from '@/features/auth/email';
import { telephoneSenegalSchema } from '@/features/auth/phone';
import { ROLES_SUPERVISION } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { prisma } from '@/lib/prisma';

const schemaRoles = z.object({
  userId: z.string().min(1).max(64),
  roles: z.array(z.enum(ROLES_ATTRIBUABLES)).min(1).max(ROLES_ATTRIBUABLES.length),
});

const schemaBlocage = z.object({
  userId: z.string().min(1).max(64),
  bloquer: z.boolean(),
});

export type ReponseUtilisateur = { success: true } | { success: false; reason: string };

/**
 * Change les rôles d'un compte (tâche 3.6).
 *
 * Les garde-fous vivent dans `roles-attribution.ts` : cette action ne fait que
 * les appliquer, après avoir relu les rôles réels de l'acteur **et** de la
 * cible en base. Chaque changement laisse une trace au journal : savoir qui a
 * donné un accès compte autant que l'accès lui-même.
 */
export async function changerRoles(input: unknown): Promise<ReponseUtilisateur> {
  const saisie = schemaRoles.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_SUPERVISION);
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const cible = await prisma.user.findUnique({
    where: { id: saisie.data.userId },
    select: { id: true, roles: true },
  });
  if (!cible) return { success: false, reason: 'introuvable' };

  const verdict = changementRolesAutorise({
    rolesActeur: role.acteur.roles,
    rolesAvant: cible.roles,
    rolesApres: saisie.data.roles,
    cibleEstActeur: cible.id === role.acteur.id,
  });
  if (!verdict.ok) return { success: false, reason: verdict.raison };

  await prisma.user.update({ where: { id: cible.id }, data: { roles: verdict.roles } });
  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'ROLES_MODIFIES',
      entity: 'User',
      entityId: cible.id,
      diff: { avant: cible.roles, apres: verdict.roles },
    },
  });

  revalidatePath('/[locale]/admin/utilisateurs', 'page');
  return { success: true };
}

/**
 * Bloque ou débloque un compte.
 *
 * Un compte bloqué perd tout pouvoir immédiatement : `verifierRole()` relit
 * `isBlocked` à chaque appel, donc une session déjà ouverte ne sert à rien.
 */
export async function basculerBlocage(input: unknown): Promise<ReponseUtilisateur> {
  const saisie = schemaBlocage.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_SUPERVISION);
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const cible = await prisma.user.findUnique({
    where: { id: saisie.data.userId },
    select: { id: true, isBlocked: true },
  });
  if (!cible) return { success: false, reason: 'introuvable' };

  if (
    !blocageAutorise({
      rolesActeur: role.acteur.roles,
      cibleEstActeur: cible.id === role.acteur.id,
      bloquer: saisie.data.bloquer,
    })
  ) {
    return { success: false, reason: 'auto-blocage' };
  }

  await prisma.user.update({
    where: { id: cible.id },
    data: { isBlocked: saisie.data.bloquer },
  });
  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: saisie.data.bloquer ? 'COMPTE_BLOQUE' : 'COMPTE_DEBLOQUE',
      entity: 'User',
      entityId: cible.id,
    },
  });

  revalidatePath('/[locale]/admin/utilisateurs', 'page');
  return { success: true };
}

const schemaCreation = z.object({
  firstName: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s'-]*$/u),
  lastName: z
    .union([
      z.literal(''),
      z
        .string()
        .trim()
        .max(40)
        .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s'-]*$/u),
    ])
    .transform((valeur) => (valeur === '' ? null : valeur))
    .optional(),
  phone: telephoneSenegalSchema,
  email: emailFacultatifSchema.optional(),
  roles: z.array(z.enum(ROLES_ATTRIBUABLES)).min(1).max(ROLES_ATTRIBUABLES.length),
});

export type ReponseCreation =
  | { success: true; id: string }
  | { success: false; reason: string };

/**
 * Crée le compte d'un collaborateur (agent, livreur, gestionnaire…).
 *
 * **Aucun mot de passe n'est créé, ni transmis.** Le compte est ouvert avec
 * son numéro ; la personne se connecte ensuite elle-même par code SMS, comme
 * un client. L'administratrice n'a donc jamais de secret à communiquer, et il
 * n'y a pas de mot de passe provisoire à changer — ni à oublier de changer.
 *
 * `phoneVerified` reste faux : c'est la première connexion par OTP qui le
 * passe à vrai. Un compte créé ici et jamais activé reste inoffensif.
 *
 * Les rôles passent par les mêmes règles que leur modification
 * (`changementRolesAutorise`) : `CLIENT` obligatoire, `ADMIN` et `SUPER_ADMIN`
 * réservés au super admin.
 */
export async function creerCompte(input: unknown): Promise<ReponseCreation> {
  const saisie = schemaCreation.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_SUPERVISION);
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const verdict = changementRolesAutorise({
    rolesActeur: role.acteur.roles,
    rolesAvant: [],
    rolesApres: saisie.data.roles,
    cibleEstActeur: false,
  });
  if (!verdict.ok) return { success: false, reason: verdict.raison };

  const existant = await prisma.user.findUnique({
    where: { phone: saisie.data.phone },
    select: { id: true },
  });
  if (existant) return { success: false, reason: 'telephone-pris' };

  try {
    const compte = await prisma.user.create({
      data: {
        firstName: saisie.data.firstName,
        lastName: saisie.data.lastName ?? null,
        name: saisie.data.firstName,
        phone: saisie.data.phone,
        phoneVerified: false,
        // Même adresse technique que l'inscription par OTP quand aucune vraie
        // adresse n'est donnée : la colonne est unique, elle ne peut pas être
        // vide pour deux comptes à la fois.
        email: saisie.data.email ?? emailTechniquePour(saisie.data.phone),
        emailVerified: false,
        roles: verdict.roles,
      },
      select: { id: true },
    });

    await prisma.auditLog.create({
      data: {
        userId: role.acteur.id,
        action: 'COMPTE_CREE',
        entity: 'User',
        entityId: compte.id,
        diff: { roles: verdict.roles, telephone: saisie.data.phone },
      },
    });

    revalidatePath('/[locale]/admin/utilisateurs', 'page');
    return { success: true, id: compte.id };
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : '';
    if (message.includes('Unique constraint')) {
      return { success: false, reason: 'email-pris' };
    }
    console.error('[utilisateurs] création impossible', erreur);
    return { success: false, reason: 'erreur' };
  }
}
