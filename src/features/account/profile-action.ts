'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';

import { z } from 'zod';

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
  locale: z.enum(['fr', 'wo']),
  preferredRegionId: z.string().regex(/^SN-[A-Z]{2}$/),
});

export async function enregistrerProfil(input: unknown) {
  const donnees = profilSchema.safeParse(input);
  if (!donnees.success) return { success: false as const, reason: 'invalid' as const };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false as const, reason: 'unauthorized' as const };

  const utilisateur = await prisma.user.findFirst({
    where: { id: session.user.id, isBlocked: false },
    select: { id: true },
  });
  if (!utilisateur) return { success: false as const, reason: 'unauthorized' as const };

  const region = await prisma.region.findUnique({
    where: { id: donnees.data.preferredRegionId },
    select: { id: true },
  });
  if (!region) return { success: false as const, reason: 'invalid' as const };

  await prisma.user.update({
    where: { id: utilisateur.id },
    data: {
      firstName: donnees.data.firstName,
      name: donnees.data.firstName,
      gender: donnees.data.gender,
      locale: donnees.data.locale,
      preferredRegionId: region.id,
    },
  });
  revalidatePath('/[locale]/compte', 'page');
  return { success: true as const, locale: donnees.data.locale };
}
