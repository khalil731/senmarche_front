import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import { redirect } from '@/i18n/navigation';
import { GestionAdresses } from '@/components/account/GestionAdresses';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function PageCompte({ params }: PageProps<'/[locale]/compte'>) {
  const [{ locale }, session] = await Promise.all([
    params,
    auth.api.getSession({ headers: await headers() }),
  ]);
  if (!session) return redirect({ href: '/connexion', locale });

  const [utilisateur, regions, adresses] = await Promise.all([
    prisma.user.findFirst({
      where: { id: session.user.id, isBlocked: false },
      select: { firstName: true, preferredRegionId: true },
    }),
    prisma.region.findMany({
      select: {
        id: true,
        name: true,
        availability: true,
        zones: {
          where: { active: true },
          select: { id: true, name: true, fee: true },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.address.findMany({
      where: { userId: session.user.id },
      include: {
        region: { select: { name: true } },
        zone: { select: { name: true } },
        _count: { select: { orders: true } },
      },
      orderBy: [{ isDefault: 'desc' }, { label: 'asc' }],
    }),
  ]);
  if (!utilisateur) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-14">
      <header className="mb-8">
        <p className="text-sm font-semibold text-primary">Sen Marché</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold">
          {utilisateur.firstName || session.user.name}
        </h1>
      </header>
      <GestionAdresses
        regions={regions}
        regionInitiale={utilisateur.preferredRegionId ?? regions[0]?.id ?? ''}
        adresses={adresses.map((adresse) => ({
          id: adresse.id,
          label: adresse.label,
          regionId: adresse.regionId,
          regionName: adresse.region.name,
          zoneId: adresse.zoneId,
          zoneName: adresse.zone?.name ?? null,
          district: adresse.district,
          landmark: adresse.landmark,
          lat: adresse.lat,
          lng: adresse.lng,
          isDefault: adresse.isDefault,
          hasOrders: adresse._count.orders > 0,
        }))}
      />
    </main>
  );
}
