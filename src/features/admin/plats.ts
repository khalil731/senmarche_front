import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/** Lecture des plats pour le dashboard (tâche 3.5). */

export const PLATS_PAR_PAGE = 30;

export async function listerPlatsAdmin(recherche?: string) {
  await io();
  const terme = recherche?.trim().slice(0, 60);
  return prisma.dish.findMany({
    where: terme
      ? {
          OR: [
            { name: { contains: terme, mode: 'insensitive' } },
            { slug: { contains: terme, mode: 'insensitive' } },
          ],
        }
      : undefined,
    select: {
      id: true,
      name: true,
      slug:true,image:true,
      prepMinutes: true,
      budgetLevel: true,
      isActive: true,
      _count: { select: { ingredients: true } },
    },
    orderBy: { name: 'asc' },
    take: PLATS_PAR_PAGE,
  });
}

export async function chargerPlatAdmin(id: string) {
  await io();
  return prisma.dish.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      nameWo: true,
      slug: true,
      description: true,
      prepMinutes: true,
      budgetLevel: true,
      audioWo: true,
      image: true,
      tags: true,
      isActive: true,
      ingredients: {
        select: {
          productId: true,
          qtyPerPerson: true,
          unit: true,
          substituteSlugs: true,
          optional: true,
          product: { select: { name: true, saleUnit: true } },
        },
      },
    },
  });
}

/**
 * Produits proposables comme ingrédients.
 *
 * Seulement l'univers Marché : on ne cuisine pas avec un fond de teint. Les
 * fiches archivées sont écartées, mais pas celles en attente — un plat peut se
 * préparer pendant qu'une fiche finit d'être relue.
 */
export async function produitsIngredients() {
  await io();
  return prisma.product.findMany({
    where: { universe: 'MARCHE', status: { in: ['PUBLIE', 'EN_ATTENTE_VALIDATION'] } },
    select: { id: true, name: true, saleUnit: true, slug: true, unitWeightG: true },
    orderBy: { name: 'asc' },
    take: 500,
  });
}
