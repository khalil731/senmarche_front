/**
 * Données de la page d'accueil (tâche 1.2).
 *
 * Tout passe par `publicProductWhere()` (règle n° 13 de CLAUDE.md) et par une
 * liste blanche de champs : la vitrine ne doit jamais pouvoir laisser filer un
 * `costPrice` ni un identifiant de partenaire vers le navigateur.
 */
import { io } from 'next/cache';

import type { Prisma } from '@/generated/prisma/client';
import { publicProductWhere } from '@/features/catalog/visibility';
import { moisCourant } from '@/features/catalog/saison';
import { CHAMPS_VIGNETTE_PRODUIT, type ProduitVignette } from '@/features/catalog/vignette';
import { prisma } from '@/lib/prisma';

const CHAMPS_VIGNETTE_PLAT = {
  id: true,
  slug: true,
  name: true,
  image:true,prepMinutes: true,
  budgetLevel: true,
} as const satisfies Prisma.DishSelect;

export type PlatVignette = Prisma.DishGetPayload<{ select: typeof CHAMPS_VIGNETTE_PLAT }>;

export type VenteFlashEnCours = {
  id: string;
  titre: string;
  /** ISO 8601 : une `Date` ne traverse pas la frontière vers un composant client. */
  finIso: string;
  articles: { id: string; prixFlash: number; produit: ProduitVignette }[];
};

/**
 * L'accueil doit s'afficher même si la base est injoignable.
 *
 * Un hero et un sélecteur d'univers sans carrousel restent une page utile ;
 * une page blanche, non. Le réseau et l'hébergement ne sont pas toujours
 * fiables — autant le prévoir ici plutôt que de le découvrir à Dakar.
 */
async function tenter<T>(lecture: () => Promise<T>, parDefaut: T): Promise<T> {
  try {
    return await lecture();
  } catch (erreur) {
    console.error('[accueil] lecture du catalogue impossible', erreur);
    return parDefaut;
  }
}

/**
 * « Produits du moment » : la sélection mise en avant par l'équipe
 * (`isFeatured`) et les produits réellement de saison.
 *
 * ⚠️ `publicProductWhere()` contient déjà un `OR` (catalogue Sen Marché ou
 * partenaire validé). Le fusionner par `...spread` avec un second `OR`
 * écraserait silencieusement la condition de visibilité — exactement la fuite
 * que la règle n° 13 veut éviter. D'où le `AND` explicite.
 */
export async function produitsDuMoment(limite = 12): Promise<ProduitVignette[]> {
  // « Le moment » dépend du jour : cette lecture ne peut pas être figée au
  // build (Next refuserait d'ailleurs de préparer la page sans ce marqueur).
  await io();
  const mois = moisCourant();

  return tenter(
    () =>
      prisma.product.findMany({
        where: {
          AND: [
            publicProductWhere(),
            { universe: 'MARCHE' },
            { OR: [{ isFeatured: true }, { seasonMonths: { has: mois } }] },
          ],
        },
        select: CHAMPS_VIGNETTE_PRODUIT,
        orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
        take: limite,
      }),
    [],
  );
}

/**
 * « Plats populaires » : classés par nombre de commandes passées.
 *
 * Avant le lancement, personne n'a commandé : le tri secondaire par nom donne
 * alors un ordre stable plutôt qu'aléatoire. Pas de champ « populaire » à
 * maintenir à la main, la vraie vie s'en charge.
 */
export function platsPopulaires(limite = 8): Promise<PlatVignette[]> {
  return tenter(
    () =>
      prisma.dish.findMany({
        where: { isActive: true },
        select: CHAMPS_VIGNETTE_PLAT,
        orderBy: [{ orders: { _count: 'desc' } }, { name: 'asc' }],
        take: limite,
      }),
    [],
  );
}

/**
 * Vente flash en cours, si elle existe.
 *
 * Les bornes sont lues côté serveur : une promotion ne doit pas dépendre de
 * l'horloge du téléphone. Les articles dont le produit n'est pas publiable
 * (fiche dépubliée, partenaire suspendu) sont filtrés par la même règle que le
 * reste du catalogue.
 */
export async function venteFlashEnCours(limiteArticles = 8): Promise<VenteFlashEnCours | null> {
  // Une promotion qui court est par nature une donnée de l'instant : elle se
  // lit à la requête, jamais au build.
  await io();
  const maintenant = new Date();

  return tenter(async () => {
    const vente = await prisma.flashSale.findFirst({
      where: { startsAt: { lte: maintenant }, endsAt: { gt: maintenant } },
      orderBy: { endsAt: 'asc' },
      select: {
        id: true,
        title: true,
        endsAt: true,
        items: {
          where: { product: publicProductWhere() },
          select: { id: true, salePrice: true, product: { select: CHAMPS_VIGNETTE_PRODUIT } },
          orderBy: { salePrice: 'asc' },
          take: limiteArticles,
        },
      },
    });

    // Une vente sans article publiable n'a rien à montrer.
    if (!vente || vente.items.length === 0) return null;

    return {
      id: vente.id,
      titre: vente.title,
      finIso: vente.endsAt.toISOString(),
      articles: vente.items.map((article) => ({
        id: article.id,
        prixFlash: article.salePrice,
        produit: article.product,
      })),
    };
  }, null);
}

/** Adresse affichable d'une image du catalogue (fichier public, média stocké ou https). */
export function adresseImage(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith('https://') || url.startsWith('/') ? url : `/${url}`;
}

export type ChiffresAccueil = { produits: number; plats: number; regions: number };

/**
 * Chiffres de l'accueil. Comptés en base à chaque visite : un chiffre
 * recopié à la main serait faux dès la prochaine saisie du catalogue.
 */
export async function chiffresAccueil(): Promise<ChiffresAccueil | null> {
  await io();
  return tenter(async () => {
    const [produits, plats, regions] = await Promise.all([
      prisma.product.count({ where: publicProductWhere() }),
      prisma.dish.count({ where: { isActive: true } }),
      prisma.region.count(),
    ]);
    return { produits, plats, regions };
  }, null);
}

export type RayonAccueil = {
  slug: string;
  nom: string;
  univers: 'MARCHE' | 'BEAUTE';
  nombre: number;
  image: string | null;
};

/**
 * Rayons de premier niveau, avec le nombre de produits publics et la photo
 * d'un de leurs produits : une catégorie n'a pas d'image à elle aujourd'hui.
 */
export async function rayonsAccueil(): Promise<RayonAccueil[]> {
  await io();
  return tenter(async () => {
    const categories = await prisma.category.findMany({
      where: { parentId: null },
      orderBy: [{ universe: 'asc' }, { sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        slug: true,
        name: true,
        universe: true,
        image: true,
        products: {
          where: publicProductWhere(),
          select: { images: true },
          orderBy: [{ isFeatured: 'desc' }, { name: 'asc' }],
          take: 1,
        },
        _count: { select: { products: { where: publicProductWhere() } } },
      },
    });
    return categories.map((categorie) => ({
      slug: categorie.slug,
      nom: categorie.name,
      univers: categorie.universe,
      nombre: categorie._count.products,
      image: adresseImage(categorie.image ?? categorie.products[0]?.images[0]),
    }));
  }, []);
}

export type PlatVedette = {
  slug: string;
  nom: string;
  image: string | null;
  minutes: number;
  ingredients: { nom: string; image: string | null }[];
};

/**
 * Le plat mis en avant dans le bloc « Je cuisine… » : le plus commandé, et
 * à défaut le ceebu jën. Seuls les ingrédients publics sont montrés.
 */
export async function platVedette(): Promise<PlatVedette | null> {
  await io();
  return tenter(async () => {
    const select = {
      slug: true,
      name: true,
      image: true,
      prepMinutes: true,
      ingredients: {
        where: { optional: false, product: publicProductWhere() },
        select: { product: { select: { name: true, images: true } } },
        take: 8,
      },
    } as const satisfies Prisma.DishSelect;
    const plat =
      (await prisma.dish.findFirst({ where: { slug: 'ceebu-jen', isActive: true }, select })) ??
      (await prisma.dish.findFirst({
        where: { isActive: true },
        orderBy: [{ orders: { _count: 'desc' } }, { name: 'asc' }],
        select,
      }));
    if (!plat || plat.ingredients.length === 0) return null;
    return {
      slug: plat.slug,
      nom: plat.name,
      image: adresseImage(plat.image),
      minutes: plat.prepMinutes,
      ingredients: plat.ingredients.map(({ product }) => ({
        nom: product.name,
        image: adresseImage(product.images[0]),
      })),
    };
  }, null);
}

export type RegionLivraison = { id: string; nom: string; etat: 'AVAILABLE' | 'SOON' };

/** Régions déjà livrées ou annoncées : le reste de la carte n'a rien à promettre. */
export async function regionsLivraison(): Promise<RegionLivraison[]> {
  await io();
  return tenter(async () => {
    const regions = await prisma.region.findMany({
      where: { availability: { in: ['AVAILABLE', 'SOON'] } },
      orderBy: [{ availability: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, availability: true },
    });
    return regions.map((region) => ({
      id: region.id,
      nom: region.name,
      etat: region.availability as 'AVAILABLE' | 'SOON',
    }));
  }, []);
}
