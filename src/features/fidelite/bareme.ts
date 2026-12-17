import { fidelite } from '@/config/site';

/**
 * Barème des Teranga Points (tâche 3.7).
 *
 * ⚠️ **Barème provisoire.** La commanditaire n'a pas confirmé la question 6.1 :
 * les valeurs viennent de `src/config/site.ts` et peuvent changer. D'où deux
 * précautions tenues partout : aucun écran public ne promet un taux, et aucune
 * valeur n'est recopiée en dur ailleurs que dans la configuration.
 *
 * Les calculs restent entiers : un point est un entier, un FCFA aussi
 * (règle n° 1).
 */

export type NiveauFidelite = 'BRONZE' | 'ARGENT' | 'OR' | 'DIAMANT';

/**
 * Points gagnés sur une commande livrée.
 *
 * Assise : le **sous-total**, pas le total. Les frais de livraison ne sont pas
 * de la marchandise, et une commande lointaine ne vaut pas plus de points
 * qu'une commande voisine.
 */
export function pointsGagnes(subtotal: number): number {
  if (!Number.isFinite(subtotal) || subtotal <= 0) return 0;
  return Math.floor(subtotal / fidelite.fcfaParPoint);
}

/** Niveau atteint avec les points des douze derniers mois. */
export function niveauPour(points12m: number): NiveauFidelite {
  let niveau: NiveauFidelite = 'BRONZE';
  for (const palier of fidelite.niveaux) {
    if (points12m >= palier.seuil) niveau = palier.tier as NiveauFidelite;
  }
  return niveau;
}

/** Points qu'il reste à gagner pour le niveau suivant, ou `null` au sommet. */
export function prochainNiveau(
  points12m: number,
): { niveau: NiveauFidelite; manquants: number } | null {
  const superieur = fidelite.niveaux.find((palier) => palier.seuil > points12m);
  if (!superieur) return null;
  return {
    niveau: superieur.tier as NiveauFidelite,
    manquants: superieur.seuil - points12m,
  };
}

/**
 * Réduction obtenue par des points, en FCFA.
 *
 * Conversion par tranches : 100 points donnent 500 FCFA, 150 points donnent
 * toujours 500 FCFA. Les points qui ne font pas une tranche restent au compte
 * plutôt que de disparaître — `pointsConsommes` dit lesquels sont débités.
 */
export function reductionPourPoints(points: number): number {
  if (!Number.isFinite(points) || points <= 0) return 0;
  const tranches = Math.floor(points / fidelite.conversion.points);
  return tranches * fidelite.conversion.reductionFcfa;
}

/** Points réellement débités pour la réduction obtenue (multiples de tranche). */
export function pointsConsommes(points: number): number {
  if (!Number.isFinite(points) || points <= 0) return 0;
  return Math.floor(points / fidelite.conversion.points) * fidelite.conversion.points;
}

/**
 * Plafond de points utilisables sur une commande.
 *
 * Deux bornes : le solde du compte, et la réduction qui laisse un total d'au
 * moins 1 FCFA — un paiement mobile de 0 FCFA n'existe pas. On ne descend donc
 * jamais la facture à zéro, même avec un gros solde.
 */
export function pointsMaximumUtilisables(
  solde: number,
  subtotal: number,
  fraisLivraison: number,
): number {
  if (solde <= 0 || subtotal <= 0) return 0;
  const reductionMax = Math.min(subtotal, subtotal + fraisLivraison - 1);
  if (reductionMax <= 0) return 0;
  const tranchesPossibles = Math.floor(reductionMax / fidelite.conversion.reductionFcfa);
  const parSolde = Math.floor(solde / fidelite.conversion.points);
  return Math.min(tranchesPossibles, parSolde) * fidelite.conversion.points;
}

/** Vérifie une demande d'utilisation de points avant d'écrire quoi que ce soit. */
export function utilisationPointsValide(
  points: number,
  solde: number,
  subtotal: number,
  fraisLivraison: number,
): boolean {
  if (!Number.isInteger(points) || points < 0) return false;
  if (points === 0) return true;
  if (points % fidelite.conversion.points !== 0) return false;
  return points <= pointsMaximumUtilisables(solde, subtotal, fraisLivraison);
}
