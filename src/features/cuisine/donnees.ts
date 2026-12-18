import { offreActive, prixEffectif } from '@/features/catalog/flash';
import { io } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { CHAMPS_VIGNETTE_PRODUIT } from '@/features/catalog/vignette';
import { publicProductWhere } from '@/features/catalog/visibility';
import { prisma } from '@/lib/prisma';

const CHAMPS_PRODUIT_CUISINE = {
  ...CHAMPS_VIGNETTE_PRODUIT,
} as const satisfies Prisma.ProductSelect;

const CHAMPS_PLAT = {
  id: true,
  slug: true,
  name: true,
  description: true,
  prepMinutes: true,
  budgetLevel: true,
  audioWo: true,
  image: true,
  tags: true,
  ingredients: {
    select: {
      id: true,
      optional: true,
      substituteSlugs: true,
      product: { select: { slug: true } },
    },
  },
} as const satisfies Prisma.DishSelect;

type PlatBrut = Prisma.DishGetPayload<{ select: typeof CHAMPS_PLAT }>;
export type DonneesPlat =
  | { etat: 'disponible'; plat: PlatCuisine; substituts: Record<string, ProduitCuisine> }
  | { etat: 'introuvable' }
  | { etat: 'indisponible' };

export type ProduitCuisine = Prisma.ProductGetPayload<{ select: typeof CHAMPS_PRODUIT_CUISINE }>;
export type PlatCuisine = Omit<PlatBrut, 'ingredients'> & {
  ingredients: (Omit<PlatBrut['ingredients'][number], 'product'> & {
    product: ProduitCuisine | null;
  })[];
};

export async function platsDisponibles() {
  await io();
  try {
    return await prisma.dish.findMany({
      where: { isActive: true },
      select: {
        id: true,
        slug: true,
        image:true,
        name: true,
        description: true,
        prepMinutes: true,
        budgetLevel: true,
      },
      orderBy: [{ orders: { _count: 'desc' } }, { name: 'asc' }],
    });
  } catch (erreur) {
    console.error('[je cuisine] liste des plats indisponible', erreur);
    return [];
  }
}

export async function chargerPlat(slug: string): Promise<DonneesPlat> {
  await io();
  try {
    const plat = await prisma.dish.findFirst({
      where: { slug, isActive: true },
      select: CHAMPS_PLAT,
    });
    if (!plat) return { etat: 'introuvable' };

    const slugsProduits = [
      ...new Set([
        ...plat.ingredients.map((ingredient) => ingredient.product.slug),
        ...plat.ingredients.flatMap((ingredient) => ingredient.substituteSlugs),
      ]),
    ];
    const produitsVisibles = slugsProduits.length
      ? await prisma.product.findMany({
          where: { AND: [publicProductWhere(), { slug: { in: slugsProduits } }] },
          select: { ...CHAMPS_PRODUIT_CUISINE, flashSales: offreActive() },
        })
      : [];
    const parSlug = Object.fromEntries(
      produitsVisibles.map((produit) => [
        produit.slug,
        { ...produit, price: prixEffectif(produit) },
      ]),
    );
    const platPublic: PlatCuisine = {
      ...plat,
      ingredients: plat.ingredients.map(({ product, ...ingredient }) => ({
        ...ingredient,
        product: parSlug[product.slug] ?? null,
      })),
    };

    return {
      etat: 'disponible',
      plat: platPublic,
      substituts: parSlug,
    };
  } catch (erreur) {
    console.error('[je cuisine] fiche du plat indisponible', erreur);
    return { etat: 'indisponible' };
  }
}
