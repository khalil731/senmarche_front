/**
 * Ventes flash — ce qu'il faut savoir ailleurs que sur le bandeau de l'accueil.
 *
 * Un produit en vente flash doit afficher le même prix partout : dans le
 * bandeau de l'accueil, dans la grille du marché et sur sa fiche. Sinon le
 * client voit 800 FCFA sur la page d'accueil et 1 000 FCFA dans la catégorie,
 * et c'est la confiance dans les prix qui part — au marché, c'est tout ce qui
 * compte.
 *
 * Les bornes de la vente sont toujours lues avec l'horloge du serveur : une
 * promotion ne doit pas dépendre de l'heure du téléphone.
 */
import type { Prisma } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';

/** Clause `where` d'une vente flash en cours à cet instant. */
export function venteFlashActiveWhere(maintenant: Date = new Date()): Prisma.FlashSaleWhereInput {
  return { startsAt: { lte: maintenant }, endsAt: { gt: maintenant } };
}

/**
 * Produit appartenant à au moins une vente flash en cours — pour le filtre
 * « en promo », qui doit attraper les remises de vente flash comme les prix
 * barrés de la fiche.
 */
export function produitEnVenteFlashWhere(maintenant: Date = new Date()): Prisma.ProductWhereInput {
  return { flashSales: { some: { flashSale: venteFlashActiveWhere(maintenant) } } };
}

/**
 * Prix flash en cours pour une liste de produits : `id du produit → prix`.
 *
 * Une seule requête pour toute la grille, plutôt qu'une par vignette. Les
 * produits sans promotion sont simplement absents du résultat.
 *
 * Si deux ventes flash se chevauchent sur un même produit — l'administration
 * (tâche 3.9) ne l'empêche pas encore — c'est le prix le plus bas qui gagne :
 * en cas de doute, le client paie moins, jamais plus.
 */
export async function prixFlashParProduit(
  idsProduits: readonly string[],
  maintenant: Date = new Date(),
): Promise<Record<string, number>> {
  if (idsProduits.length === 0) return {};

  const articles = await prisma.flashSaleItem.findMany({
    where: {
      productId: { in: [...idsProduits] },
      flashSale: venteFlashActiveWhere(maintenant),
    },
    select: { productId: true, salePrice: true },
    // Prix décroissant : le dernier écrit dans l'objet gagne, donc le plus bas.
    orderBy: { salePrice: 'desc' },
  });

  return Object.fromEntries(articles.map((article) => [article.productId, article.salePrice]));
}

export function offreActive() {
  return {
    where: { flashSale: venteFlashActiveWhere() },
    select: { salePrice: true },
    orderBy: { salePrice: 'asc' as const },
    take: 1,
  };
}

export function prixEffectif(produit: { price: number; flashSales: { salePrice: number }[] }) {
  return Math.min(produit.price, produit.flashSales[0]?.salePrice ?? produit.price);
}
