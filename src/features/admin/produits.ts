import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/** Lecture des fiches produit pour le dashboard (tâche 3.4). */

export const PRODUITS_PAR_PAGE = 25;
export const PAGES_PRODUITS_MAX = 40;

export async function listerProduitsAdmin(options: {
  statut?: string;
  recherche?: string;
  rupture?: boolean;
  page?: number;
}) {
  await io();

  const page = Math.min(Math.max(1, Math.trunc(options.page ?? 1) || 1), PAGES_PRODUITS_MAX);
  const recherche = options.recherche?.trim().slice(0, 60);

  const where = {
    ...(options.statut ? { status: options.statut as 'PUBLIE' } : {}),
    ...(options.rupture ? { stock: { lte: 0 } } : {}),
    ...(recherche
      ? {
          OR: [
            { name: { contains: recherche, mode: 'insensitive' as const } },
            { slug: { contains: recherche, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [produits, total] = await Promise.all([
    prisma.product.findMany({
      where,
      select: {
        id: true,
        name: true,
        slug:true,images:true,
        price: true,
        stock: true,
        status: true,
        isActive: true,
        universe: true,
        category: { select: { name: true } },
        partner: { select: { name: true, status: true } },
      },
      orderBy: [{ updatedAt: 'desc' }],
      skip: (page - 1) * PRODUITS_PAR_PAGE,
      take: PRODUITS_PAR_PAGE,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    produits,
    total,
    page,
    pages: Math.min(Math.max(1, Math.ceil(total / PRODUITS_PAR_PAGE)), PAGES_PRODUITS_MAX),
  };
}

export async function chargerProduitAdmin(id: string) {
  await io();
  return prisma.product.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      nameWo: true,
      slug: true,
      description: true,
      universe: true,
      categoryId: true,
      partnerId: true,
      price: true,
      costPrice: true,
      compareAt: true,
      saleUnit: true,
      unitWeightG: true,
      stock: true,
      isLocal: true,
      isFeatured: true,
      isActive: true,
      status: true,
      seasonMonths: true,
      images: true,
      genderTarget: true,
    },
  });
}

/** Listes déroulantes du formulaire : catégories et fournisseurs. */
export async function referencesProduit() {
  await io();
  const [categories, partenaires] = await Promise.all([
    prisma.category.findMany({
      select: { id: true, name: true, universe: true },
      orderBy: [{ universe: 'asc' }, { name: 'asc' }],
    }),
    prisma.partner.findMany({
      where: { status: { in: ['VALIDE', 'EN_ATTENTE_VALIDATION'] } },
      select: { id: true, name: true, status: true },
      orderBy: { name: 'asc' },
      take: 300,
    }),
  ]);
  return { categories, partenaires };
}
