/**
 * Visibilité publique du catalogue — point de passage unique.
 *
 * Règle n° 13 de CLAUDE.md : un produit n'est visible d'un client que si sa
 * fiche est publiée **et** que son partenaire est validé. Les deux conditions
 * comptent : une vendeuse dont le dossier est encore en instruction (ou qui a
 * été suspendue) ne doit vendre à personne, même si ses fiches produits avaient
 * déjà été publiées.
 *
 * Ce filtre ne doit jamais être réécrit à la main dans une page ou une Server
 * Action : toute requête de catalogue côté client passe par ici.
 */
import type { Prisma } from '@/generated/prisma/client';

/**
 * Clause `where` à fusionner dans toute requête `product.findMany` publique.
 *
 * @example
 * prisma.product.findMany({ where: { ...publicProductWhere(), categoryId } })
 */
export function publicProductWhere(): Prisma.ProductWhereInput {
  return {
    status: 'PUBLIE',
    isActive: true,
    // Produit du catalogue Sen Marché (sans partenaire) ou produit d'un
    // partenaire dont le dossier est validé.
    OR: [{ partnerId: null }, { partner: { status: 'VALIDE' } }],
  };
}

/**
 * Même règle, appliquée à un objet déjà chargé — pour les cas où l'on tient un
 * produit en main (page produit, lien partagé, cache) et où il faut décider de
 * le montrer ou de renvoyer un 404.
 */
export function estProduitPublic(produit: {
  status: string;
  isActive: boolean;
  partner?: { status: string } | null;
}): boolean {
  if (produit.status !== 'PUBLIE' || !produit.isActive) return false;
  if (!produit.partner) return true;
  return produit.partner.status === 'VALIDE';
}

/**
 * Partenaires dont la page publique et le badge produit sont affichables.
 * Un dossier en brouillon, en instruction, refusé ou suspendu n'existe pas
 * pour un visiteur.
 */
export function publicPartnerWhere(): Prisma.PartnerWhereInput {
  return { status: 'VALIDE' };
}

/**
 * Champs d'un partenaire qu'on accepte d'envoyer au navigateur.
 *
 * Liste blanche volontaire : `phone`, `payoutPhone`, `payoutProvider`,
 * `contactName`, `marginRate` et `reliability` ne sortent jamais vers un
 * client (CLAUDE.md règle n° 13). Un `select` explicite évite la fuite au
 * prochain champ ajouté au modèle.
 */
export const PARTENAIRE_CHAMPS_PUBLICS = {
  id: true,
  slug: true,
  type: true,
  name: true,
  market: true,
  regionId: true,
  gieMembers: true,
  story: true,
  photo: true,
} as const satisfies Prisma.PartnerSelect;
