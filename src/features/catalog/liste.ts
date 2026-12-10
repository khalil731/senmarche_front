/**
 * Lecture du catalogue pour les pages univers et catégories (tâche 1.3).
 *
 * Toute requête part de `publicProductWhere()` (règle n° 13) et ne remonte que
 * les champs de la liste blanche `CHAMPS_VIGNETTE_PRODUIT` : une grille de
 * catalogue n'a jamais à connaître un prix de cession ni un identifiant de
 * partenaire.
 */
import { io } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import {
  PAGES_MAX,
  PRODUITS_PAR_PAGE,
  type FiltresCatalogue,
  type Tri,
} from '@/features/catalog/filtres';
import { produitEnVenteFlashWhere, prixFlashParProduit } from '@/features/catalog/flash';
import { publicProductWhere } from '@/features/catalog/visibility';
import { CHAMPS_VIGNETTE_PRODUIT, type ProduitVignette } from '@/features/catalog/vignette';
import type { Univers } from '@/features/navigation/liens';
import { prisma } from '@/lib/prisma';

/** `marche` dans les URL et la navigation, `MARCHE` en base. */
function universPrisma(univers: Univers): 'MARCHE' | 'BEAUTE' {
  return univers === 'beaute' ? 'BEAUTE' : 'MARCHE';
}

/** Champs d'une catégorie affichables : rien de confidentiel, mais un `select` par principe. */
const CHAMPS_CATEGORIE = {
  id: true,
  slug: true,
  name: true,
  nameWo: true,
} as const satisfies Prisma.CategorySelect;

export type CategorieCatalogue = Prisma.CategoryGetPayload<{
  select: typeof CHAMPS_CATEGORIE;
}>;

export type CategorieArbre = CategorieCatalogue & {
  /** Sous-catégories, affichées quand la catégorie parente est ouverte. */
  enfants: CategorieCatalogue[];
};

/** Ordre d'affichage : celui voulu par l'équipe, puis alphabétique. */
const ORDRE_CATEGORIES = [
  { sortOrder: 'asc' },
  { name: 'asc' },
] satisfies Prisma.CategoryOrderByWithRelationInput[];

/**
 * Une catégorie ne mérite une puce que si elle mène quelque part : au moins un
 * produit publiable chez elle ou chez l'une de ses sous-catégories.
 *
 * Deux niveaux, comme les URL (`/marche/legumes`) : le jour où l'arborescence
 * en gagnera un troisième, il faudra une requête récursive.
 */
function categorieNonVideWhere(): Prisma.CategoryWhereInput {
  return {
    OR: [
      { products: { some: publicProductWhere() } },
      { children: { some: { products: { some: publicProductWhere() } } } },
    ],
  };
}

/**
 * Catégories de premier niveau d'un univers, avec leurs sous-catégories.
 *
 * Les catégories vides sont écartées : une puce « Beauté » qui ouvre une
 * grille vide donne l'impression d'une application cassée, alors que c'est
 * simplement le catalogue qui n'est pas encore saisi (tâche 4.8).
 */
export async function categoriesDUnivers(univers: Univers): Promise<CategorieArbre[]> {
  const categories = await prisma.category.findMany({
    where: {
      universe: universPrisma(univers),
      parentId: null,
      ...categorieNonVideWhere(),
    },
    select: {
      ...CHAMPS_CATEGORIE,
      children: {
        where: categorieNonVideWhere(),
        select: CHAMPS_CATEGORIE,
        orderBy: ORDRE_CATEGORIES,
      },
    },
    orderBy: ORDRE_CATEGORIES,
  });

  return categories.map(({ children, ...categorie }) => ({ ...categorie, enfants: children }));
}

/**
 * Catégorie ouverte par l'URL, avec ses sous-catégories.
 *
 * `Category.slug` est unique dans toute la base : une URL plate
 * (`/marche/tomates`) suffit, sans avoir à écrire le chemin complet de
 * l'arborescence ni à vérifier la filiation à chaque navigation. L'univers est
 * quand même contrôlé, pour qu'une catégorie Beauté ne s'ouvre pas sous
 * `/marche`.
 */
export async function categorieParSlug(
  slug: string,
  univers: Univers,
): Promise<CategorieArbre | null> {
  const categorie = await prisma.category.findFirst({
    where: { slug, universe: universPrisma(univers) },
    select: {
      ...CHAMPS_CATEGORIE,
      children: { select: CHAMPS_CATEGORIE, orderBy: ORDRE_CATEGORIES },
    },
  });

  if (!categorie) return null;

  const { children, ...reste } = categorie;
  return { ...reste, enfants: children };
}

/**
 * Tri de la grille. Chaque ordre se termine par `name` puis `id` : sans
 * dernier critère stable, deux produits de même prix peuvent changer de place
 * entre deux requêtes, et la pagination afficherait l'un deux fois et
 * oublierait l'autre.
 */
const ORDRES: Record<Tri, Prisma.ProductOrderByWithRelationInput[]> = {
  recommande: [{ isFeatured: 'desc' }, { ratingAvg: 'desc' }],
  'prix-croissant': [{ price: 'asc' }],
  'prix-decroissant': [{ price: 'desc' }],
  nouveautes: [{ createdAt: 'desc' }],
};

function ordrePour(tri: Tri): Prisma.ProductOrderByWithRelationInput[] {
  return [...ORDRES[tri], { name: 'asc' }, { id: 'asc' }];
}

export type GrilleCatalogue = {
  produits: ProduitVignette[];
  /** `id du produit → prix flash`, pour les produits en vente flash. */
  prixFlash: Record<string, number>;
  /** Nombre total de produits correspondant aux filtres, toutes pages confondues. */
  total: number;
  /** Page à charger ensuite, ou `null` quand la grille est complète. */
  pageSuivante: number | null;
  /** La base n'a pas répondu : grille vide, mais ce n'est pas un catalogue vide. */
  indisponible: boolean;
};

const GRILLE_INDISPONIBLE: GrilleCatalogue = {
  produits: [],
  prixFlash: {},
  total: 0,
  pageSuivante: null,
  indisponible: true,
};

/**
 * Conditions de filtrage, hors visibilité publique.
 *
 * ⚠️ Chaque clause est un élément de `AND` et jamais un `...spread` : le `OR`
 * de `publicProductWhere()` et celui du filtre « promo » doivent cohabiter
 * sans s'écraser (voir la mise en garde dans `features/catalog/accueil.ts`).
 */
function clausesFiltres(filtres: FiltresCatalogue, maintenant: Date): Prisma.ProductWhereInput[] {
  const clauses: Prisma.ProductWhereInput[] = [];

  // Le filtre porte sur le prix public de la fiche. Un produit dont seul le
  // prix flash descend sous la borne reste donc dehors : à revoir quand
  // l'administration pilotera les ventes flash (tâche 3.9).
  if (filtres.prixMin !== undefined || filtres.prixMax !== undefined) {
    clauses.push({ price: { gte: filtres.prixMin, lte: filtres.prixMax } });
  }

  if (filtres.local) clauses.push({ isLocal: true });

  if (filtres.gie) clauses.push({ partner: { type: 'GIE', status: 'VALIDE' } });

  // « En promo » = prix barré sur la fiche **ou** vente flash en cours. Les
  // deux comptent : pour le client, c'est la même chose.
  if (filtres.promo) {
    clauses.push({
      OR: [
        { compareAt: { gt: prisma.product.fields.price } },
        produitEnVenteFlashWhere(maintenant),
      ],
    });
  }

  return clauses;
}

/**
 * Une page de grille, et de quoi savoir s'il en reste.
 *
 * Pagination cumulative : la page 3 relit les pages 1 à 3 d'un coup. C'est
 * volontaire — le défilement infini se fait en remplaçant l'URL
 * (`?page=3`), donc le serveur doit pouvoir rendre la grille entière
 * directement, qu'on arrive par un lien partagé ou en ayant défilé. Au
 * plafond de `PAGES_MAX`, cela reste quelques centaines de lignes ; un
 * catalogue de dizaines de milliers de produits demanderait une pagination par
 * curseur.
 *
 * La base injoignable ne doit pas donner une page d'erreur : la grille se
 * replie sur `indisponible`, et la page propose de réessayer.
 */
export async function listerProduits({
  univers,
  idsCategories,
  filtres,
}: {
  univers: Univers;
  /** Catégorie ouverte et ses sous-catégories. Vide = tout l'univers. */
  idsCategories?: readonly string[];
  filtres: FiltresCatalogue;
}): Promise<GrilleCatalogue> {
  // Promotions et saison dépendent de l'instant : cette lecture ne peut pas
  // être figée au build.
  await io();
  const maintenant = new Date();

  const where: Prisma.ProductWhereInput = {
    AND: [
      publicProductWhere(),
      { universe: universPrisma(univers) },
      ...(idsCategories && idsCategories.length > 0
        ? [{ categoryId: { in: [...idsCategories] } } satisfies Prisma.ProductWhereInput]
        : []),
      ...clausesFiltres(filtres, maintenant),
    ],
  };

  const aLire = filtres.page * PRODUITS_PAR_PAGE;

  try {
    const [lignes, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: CHAMPS_VIGNETTE_PRODUIT,
        orderBy: ordrePour(filtres.tri),
        // Une ligne de plus que nécessaire : sa présence dit « il en reste »,
        // sans payer un second `count` juste pour afficher un bouton.
        take: aLire + 1,
      }),
      prisma.product.count({ where }),
    ]);

    const produits = lignes.slice(0, aLire);
    const prixFlash = await prixFlashParProduit(
      produits.map((produit) => produit.id),
      maintenant,
    );

    return {
      produits,
      prixFlash,
      total,
      // Au plafond, on arrête de proposer la suite : la grille est longue, et
      // c'est un filtre ou la recherche qu'il faut, pas une page de plus.
      pageSuivante: lignes.length > aLire && filtres.page < PAGES_MAX ? filtres.page + 1 : null,
      indisponible: false,
    };
  } catch (erreur) {
    console.error('[catalogue] lecture de la grille impossible', erreur);
    return GRILLE_INDISPONIBLE;
  }
}
