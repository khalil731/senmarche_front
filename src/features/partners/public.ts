import { io } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { PARTENAIRE_CHAMPS_PUBLICS, publicPartnerWhere } from '@/features/catalog/visibility';
import { prisma } from '@/lib/prisma';

const CHAMPS_FICHE_PARTENAIRE = {
  ...PARTENAIRE_CHAMPS_PUBLICS,
} as const satisfies Prisma.PartnerSelect;

export type PartenairePublic = Prisma.PartnerGetPayload<{
  select: typeof PARTENAIRE_CHAMPS_PUBLICS;
}>;

/** Charge uniquement les profils validés et les informations destinées au public. */
export async function chargerPartenairePublic(slug: string) {
  await io();

  return prisma.partner.findFirst({
    where: { ...publicPartnerWhere(), slug },
    select: CHAMPS_FICHE_PARTENAIRE,
  });
}

/**
 * Taille d'une page d'annuaire.
 *
 * L'annuaire vit aussi dans l'accueil : sans borne, chaque visite chargerait
 * tous les dossiers validés, photos comprises. Trente tiennent dans une grille
 * et dans le forfait de qui la fait défiler.
 */
export const PARTENAIRES_PAR_PAGE = 30;

/** Bride le nombre de pages atteignables, comme le catalogue (`PAGES_MAX`). */
export const PAGES_PARTENAIRES_MAX = 20;

/** Aperçu de l'annuaire sur l'accueil : quelques profils, pas la liste entière. */
export const PARTENAIRES_APERCU = 6;

/**
 * Annuaire public des partenaires, sans exposer leurs produits précis.
 *
 * `page` est bornée des deux côtés : une URL fabriquée à la main
 * (`?page=100000`) ne doit pas se traduire par un `OFFSET` géant en base.
 */
export async function listerPartenairesPublics(
  limite = PARTENAIRES_PAR_PAGE,
  page = 1,
): Promise<PartenairePublic[]> {
  await io();

  const taille = Math.min(Math.max(1, limite), PARTENAIRES_PAR_PAGE);
  const numero = Math.min(Math.max(1, Math.trunc(page) || 1), PAGES_PARTENAIRES_MAX);

  return prisma.partner.findMany({
    where: publicPartnerWhere(),
    select: PARTENAIRE_CHAMPS_PUBLICS,
    orderBy: [{ name: 'asc' }],
    skip: (numero - 1) * taille,
    take: taille,
  });
}

/** Nombre de profils publiables, pour la pagination et le compteur. */
export async function compterPartenairesPublics(): Promise<number> {
  await io();
  return prisma.partner.count({ where: publicPartnerWhere() });
}
