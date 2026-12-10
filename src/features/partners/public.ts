import { io } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { CHAMPS_VIGNETTE_PRODUIT } from '@/features/catalog/vignette';
import { PARTENAIRE_CHAMPS_PUBLICS, publicPartnerWhere } from '@/features/catalog/visibility';
import { prisma } from '@/lib/prisma';

const CHAMPS_FICHE_PARTENAIRE = {
  ...PARTENAIRE_CHAMPS_PUBLICS,
  products: {
    where: { status: 'PUBLIE', isActive: true },
    select: CHAMPS_VIGNETTE_PRODUIT,
    orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
  },
} as const satisfies Prisma.PartnerSelect;

/** Charge uniquement les profils validés et les informations destinées au public. */
export async function chargerPartenairePublic(slug: string) {
  await io();

  return prisma.partner.findFirst({
    where: { ...publicPartnerWhere(), slug },
    select: CHAMPS_FICHE_PARTENAIRE,
  });
}
