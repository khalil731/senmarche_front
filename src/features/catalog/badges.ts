/**
 * Badges et prix affichés sur une carte produit (tâche 1.4) — logique pure.
 *
 * Extraite du composant pour être testable sans rendu : « est-ce que ce produit
 * porte le badge Promo ? » est une question de données, et c'est exactement le
 * genre de règle qui se casse en silence quand elle vit au milieu du JSX.
 */
import { remisePourcent } from '@/lib/money';
import { estDeSaison } from '@/features/catalog/saison';

/**
 * Badges de la carte produit (design system § 4, tâche 1.4).
 *
 * Les clés correspondent aux clés de traduction de l'espace `produit` : le
 * composant n'a donc aucune table de correspondance à tenir à jour.
 */
export type BadgeProduit = 'local' | 'deSaison' | 'promo';

export type PrixVignette = {
  /** Prix réellement demandé, promotions comprises. */
  prixAffiche: number;
  /** Prix à barrer, ou `null` s'il n'y a pas de promotion crédible. */
  prixBarre: number | null;
  /** Pourcentage de remise, 0 s'il n'y a rien à annoncer. */
  remise: number;
};

/**
 * Résout le prix à montrer, le prix à barrer et la remise.
 *
 * Deux sources de promotion peuvent se présenter : la vente flash en cours
 * (`prixFlash`, qui gagne toujours) et le prix barré de la fiche (`compareAt`).
 * Une fiche peut très bien porter un `compareAt` incohérent — inférieur ou égal
 * au prix courant — par une faute de saisie en admin : `remisePourcent()` rend
 * alors 0, et on refuse de barrer quoi que ce soit plutôt que d'afficher une
 * fausse bonne affaire.
 */
export function prixVignette({
  price,
  compareAt,
  prixFlash,
}: {
  price: number;
  compareAt?: number | null;
  prixFlash?: number;
}): PrixVignette {
  const prixAffiche = prixFlash ?? price;
  const candidatBarre = prixFlash ? price : (compareAt ?? null);
  const remise = candidatBarre ? remisePourcent(candidatBarre, prixAffiche) : 0;

  return {
    prixAffiche,
    prixBarre: remise > 0 ? candidatBarre : null,
    remise,
  };
}

/**
 * Badges d'un produit, dans l'ordre d'affichage.
 *
 * « Promo » vient en dernier parce qu'il est déjà signalé en grand sur la photo
 * par la pastille de pourcentage : dans la rangée de badges, il sert surtout à
 * faire le lien avec le filtre « En promo » de la tâche 1.3.
 */
export function badgesProduit(
  produit: {
    isLocal: boolean;
    seasonMonths: readonly number[];
  },
  prix: Pick<PrixVignette, 'remise'>,
  mois?: number,
): BadgeProduit[] {
  const badges: BadgeProduit[] = [];
  if (produit.isLocal) badges.push('local');
  if (estDeSaison(produit.seasonMonths, mois)) badges.push('deSaison');
  if (prix.remise > 0) badges.push('promo');
  return badges;
}
