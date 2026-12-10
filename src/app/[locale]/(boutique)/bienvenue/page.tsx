import { headers } from 'next/headers';

import { notFound } from 'next/navigation';

import { redirect } from '@/i18n/navigation';
import { OnboardingForm } from '@/components/auth/OnboardingForm';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function PageBienvenue({
  params,
}: PageProps<'/[locale]/bienvenue'>) {
  const [{ locale }, session] = await Promise.all([
    params,
    auth.api.getSession({ headers: await headers() }),
  ]);

  if (!session) return redirect({ href: '/connexion', locale });

  const utilisateur = await prisma.user.findFirst({
    where: { id: session.user.id, isBlocked: false },
    select: { firstName: true, gender: true },
  });
  if (!utilisateur) notFound();
  if (utilisateur.firstName) redirect({ href: '/compte', locale });

  const regions = await prisma.region.findMany({
    select: { id: true, name: true, availability: true },
    orderBy: { name: 'asc' },
  });

  return (
    <OnboardingForm
      prenomInitial={utilisateur.firstName ?? ''}
      genreInitial={utilisateur.gender}
      regions={regions}
    />
  );
}
