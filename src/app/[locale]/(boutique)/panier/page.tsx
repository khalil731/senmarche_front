import { headers } from 'next/headers';

import { PanierClient } from '@/components/shop/PanierClient';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function PagePanier() {
  const session = await auth.api.getSession({ headers: await headers() });
  const adresses = session
    ? await prisma.address.findMany({
        where: { userId: session.user.id },
        select: {
          id: true,
          label: true,
          district: true,
          isDefault: true,
          region: { select: { name: true } },
          zone: { select: { name: true, fee: true, minOrder: true, active: true } },
        },
        orderBy: [{ isDefault: 'desc' }, { label: 'asc' }],
      })
    : [];

  return (
    <PanierClient
      compteId={session?.user.id ?? null}
      adresses={adresses.map((adresse) => ({
        id: adresse.id,
        label: adresse.label,
        district: adresse.district,
        regionName: adresse.region.name,
        zoneName: adresse.zone?.active ? adresse.zone.name : null,
        fee: adresse.zone?.active ? adresse.zone.fee : null,
        minOrder: adresse.zone?.active ? adresse.zone.minOrder : null,
      }))}
    />
  );
}
