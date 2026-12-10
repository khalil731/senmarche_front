/**
 * Données publiques de la fiche produit (tâche 1.5).
 *
 * Chaque lecture repasse par `publicProductWhere()` et une liste blanche : le
 * prix de cession, l'identité du partenaire et les champs de modération ne
 * traversent jamais la frontière serveur/client.
 */
import { io } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { CHAMPS_VIGNETTE_PRODUIT, type ProduitVignette } from '@/features/catalog/vignette';
import { PARTENAIRE_CHAMPS_PUBLICS, publicProductWhere } from '@/features/catalog/visibility';
import { prisma } from '@/lib/prisma';

const CHAMPS_FICHE_PRODUIT = {
  ...CHAMPS_VIGNETTE_PRODUIT,
  description: true,
  universe: true,
  categoryId: true,
  price: true,
  compareAt: true,
  images: true,
  ratingAvg: true,
  ratingCount: true,
  category: { select: { name: true, slug: true } },
  partner: {
    select: {
      ...PARTENAIRE_CHAMPS_PUBLICS,
    },
  },
  reviews: {
    where: { approved: true },
    select: { id: true, rating: true, comment: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 8,
  },
} as const satisfies Prisma.ProductSelect;

export type FicheProduit = Prisma.ProductGetPayload<{
  select: typeof CHAMPS_FICHE_PRODUIT;
}>;

export type DonneesFicheProduit =
  | { etat: 'indisponible' }
  | { etat: 'introuvable' }
  | {
      etat: 'disponible';
      produit: FicheProduit;
      prixFlash: number | null;
      similaires: ProduitVignette[];
    };

/** Charge une fiche et jusqu'à quatre produits du même rayon. */
export async function chargerFicheProduit(slug: string): Promise<DonneesFicheProduit> {
  await io();
  const maintenant = new Date();

  let produit: FicheProduit | null;
  try {
    produit = await prisma.product.findFirst({
      where: { AND: [publicProductWhere(), { slug }] },
      select: CHAMPS_FICHE_PRODUIT,
    });
  } catch (erreur) {
    console.error('[fiche produit] lecture impossible', erreur);
    return { etat: 'indisponible' };
  }

  if (!produit) return { etat: 'introuvable' };

  let prixFlash: number | null = null;
  try {
    const articleFlash = await prisma.flashSaleItem.findFirst({
      where: {
        productId: produit.id,
        flashSale: { startsAt: { lte: maintenant }, endsAt: { gt: maintenant } },
      },
      select: { salePrice: true },
      orderBy: { salePrice: 'asc' },
    });
    prixFlash = articleFlash?.salePrice ?? null;
  } catch (erreur) {
    console.error('[fiche produit] prix flash indisponible', erreur);
  }

  let similaires: ProduitVignette[] = [];
  try {
    similaires = await prisma.product.findMany({
      where: {
        AND: [
          publicProductWhere(),
          { universe: produit.universe, categoryId: produit.categoryId, id: { not: produit.id } },
        ],
      },
      select: CHAMPS_VIGNETTE_PRODUIT,
      orderBy: [{ isFeatured: 'desc' }, { ratingAvg: 'desc' }, { name: 'asc' }],
      take: 4,
    });
  } catch (erreur) {
    // Une fiche reste utile si la seconde requête échoue : seuls les similaires
    // disparaissent, au lieu de transformer une page valide en erreur.
    console.error('[fiche produit] produits similaires indisponibles', erreur);
  }

  return { etat: 'disponible', produit, prixFlash, similaires };
}
