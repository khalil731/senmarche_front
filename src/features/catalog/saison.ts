/**
 * Saisonnalité des produits — `Product.seasonMonths` (1..12).
 *
 * Au marché, « de saison » veut dire « il y en a en ce moment, et moins cher » :
 * c'est l'argument de vente de la mangue en juin ou du madd en mai. Le badge ne
 * doit donc apparaître que pour les produits réellement saisonniers, pas pour
 * l'oignon qu'on trouve toute l'année.
 */

/**
 * Mois courant (1..12) à l'heure de Dakar.
 *
 * Le serveur peut tourner en UTC ou sur un fuseau européen : lire le mois avec
 * `new Date().getMonth()` ferait basculer la saison quelques heures trop tôt ou
 * trop tard. Le Sénégal est à UTC+0 toute l'année (pas d'heure d'été), mais on
 * nomme le fuseau plutôt que de s'appuyer sur celui de la machine.
 */
export function moisCourant(date: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat('fr-FR', { timeZone: 'Africa/Dakar', month: 'numeric' }).format(date),
  );
}

/**
 * Un produit est « de saison » s'il déclare des mois **et** que l'on est dedans.
 * Une liste vide signifie « disponible toute l'année » : pas de badge, sinon il
 * perdrait tout son sens à force d'être partout.
 */
export function estDeSaison(
  moisDuProduit: readonly number[],
  mois: number = moisCourant(),
): boolean {
  return moisDuProduit.length > 0 && moisDuProduit.includes(mois);
}
