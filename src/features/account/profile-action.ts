'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import { emailFacultatifSchema } from '@/features/auth/email';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const profilSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s'-]*$/u),
  gender: z.enum(['F', 'M', 'X']),
  locale: z.enum(['fr', 'en']),
  preferredRegionId: z.string().regex(/^SN-[A-Z]{2}$/),
  // Facultatif : le client décide s'il en donne un (et peut le retirer).
  email: emailFacultatifSchema.optional(),
});

export async function enregistrerProfil(input: unknown) {
  const donnees = profilSchema.safeParse(input);
  if (!donnees.success) return { success: false as const, reason: 'invalid' as const };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false as const, reason: 'unauthorized' as const };

  const utilisateur = await prisma.user.findFirst({
    where: { id: session.user.id, isBlocked: false },
    select: { id: true, email: true },
  });
  if (!utilisateur) return { success: false as const, reason: 'unauthorized' as const };

  const region = await prisma.region.findUnique({
    where: { id: donnees.data.preferredRegionId },
    select: { id: true },
  });
  if (!region) return { success: false as const, reason: 'invalid' as const };

  // L'e-mail n'est touché que s'il figure dans la saisie : une sauvegarde de
  // profil qui ne parle pas d'e-mail ne doit pas en effacer un.
  const email =
    donnees.data.email === undefined || donnees.data.email === utilisateur.email
      ? {}
      : { email: donnees.data.email, emailVerified: false };

  try {
    await prisma.user.update({
      where: { id: utilisateur.id },
      data: {
        firstName: donnees.data.firstName,
        name: donnees.data.firstName,
        gender: donnees.data.gender,
        locale: donnees.data.locale,
        preferredRegionId: region.id,
        ...email,
      },
    });
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : '';
    if (message.includes('Unique constraint')) {
      return { success: false as const, reason: 'email-pris' as const };
    }
    throw erreur;
  }

  revalidatePath('/[locale]/compte', 'page');
  return { success: true as const, locale: donnees.data.locale };
}
