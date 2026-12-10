'use server';

import { headers } from 'next/headers';

import { z } from 'zod';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const onboardingSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[\p{L}\p{M}][\p{L}\p{M}\s'-]*$/u),
  gender: z.enum(['F', 'M', 'X']),
  regionId: z.string().regex(/^SN-[A-Z]{2}$/),
});

/** Enregistre uniquement le profil de la session courante et sa région préférée. */
export async function enregistrerOnboarding(valeurs: unknown) {
  const resultat = onboardingSchema.safeParse(valeurs);
  if (!resultat.success) return { success: false as const, reason: 'invalid' as const };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false as const, reason: 'unauthenticated' as const };

  const utilisateur = await prisma.user.findFirst({
    where: { id: session.user.id, isBlocked: false },
    select: { id: true },
  });
  if (!utilisateur) return { success: false as const, reason: 'unauthenticated' as const };

  const region = await prisma.region.findUnique({
    where: { id: resultat.data.regionId },
    select: { id: true },
  });
  if (!region) return { success: false as const, reason: 'invalid' as const };

  await prisma.user.update({
    where: { id: utilisateur.id },
    data: {
      firstName: resultat.data.firstName,
      name: resultat.data.firstName,
      gender: resultat.data.gender,
      preferredRegionId: region.id,
    },
  });

  return { success: true as const };
}
