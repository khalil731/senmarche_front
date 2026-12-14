import { io } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { PARTENAIRE_CHAMPS_PUBLICS, publicPartnerWhere } from '@/features/catalog/visibility';
import { prisma } from '@/lib/prisma';

const CHAMPS_FICHE_PARTENAIRE = {
  ...PARTENAIRE_CHAMPS_PUBLICS,
} as const satisfies Prisma.PartnerSelect;

/** Charge uniquement les profils validés et les informations destinées au public. */
export async function chargerPartenairePublic(slug: string) {
  await io();

  return prisma.partner.findFirst({
    where: { ...publicPartnerWhere(), slug },
    select: CHAMPS_FICHE_PARTENAIRE,
  });
}

/** Annuaire public des partenaires, sans exposer leurs produits précis. */
export async function listerPartenairesPublics() {
  await io();
  return prisma.partner.findMany({
    where: publicPartnerWhere(),
    select: PARTENAIRE_CHAMPS_PUBLICS,
    orderBy: [{ name: 'asc' }],
  });
}
