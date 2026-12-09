/**
 * Argent — règle n° 1 de CLAUDE.md : le FCFA est TOUJOURS un entier.
 *
 * Le franc CFA n'a pas de subdivision en usage : aucun montant ne doit jamais
 * être un `Float`, ni en base (Prisma `Int`), ni en mémoire, ni dans une API.
 * Toute arithmétique passe par ces helpers pour éviter les arrondis sauvages.
 */

/** Plus petite coupure en circulation — sert aux arrondis d'affichage de prix. */
export const PLUS_PETITE_PIECE_FCFA = 5;

export class MontantInvalideError extends Error {
  constructor(valeur: unknown) {
    super(`Montant FCFA invalide : ${String(valeur)} (entier attendu)`);
    this.name = 'MontantInvalideError';
  }
}

/** Garde-fou : refuse tout montant non entier avant écriture en base. */
export function assertFcfa(montant: number): number {
  if (!Number.isInteger(montant)) {
    throw new MontantInvalideError(montant);
  }
  return montant;
}

/**
 * Formate un montant pour l'affichage : `1 500 FCFA`.
 * Espace insécable fine entre les milliers et avant « FCFA », pour que le prix
 * ne soit jamais coupé en fin de ligne sur un écran de 360 px.
 */
export function formatFcfa(montant: number, options?: { avecDevise?: boolean }): string {
  const avecDevise = options?.avecDevise ?? true;
  const entier = Math.round(montant);
  const chiffres = new Intl.NumberFormat('fr-SN', {
    maximumFractionDigits: 0,
    useGrouping: true,
  }).format(entier);

  // Intl peut renvoyer une espace fine insécable (U+202F) ou normale selon l'ICU :
  // on normalise sur l'espace insécable classique, mieux rendue par les polices web.
  const normalise = chiffres.replace(/[  \s]/g, ' ');
  return avecDevise ? `${normalise} FCFA` : normalise;
}

/** Arrondit au multiple de 5 FCFA supérieur (prix affichables au marché). */
export function arrondiPiece(montant: number): number {
  return Math.ceil(montant / PLUS_PETITE_PIECE_FCFA) * PLUS_PETITE_PIECE_FCFA;
}

/** Applique un pourcentage de remise et renvoie un entier. */
export function appliquerRemise(montant: number, pourcentage: number): number {
  assertFcfa(montant);
  if (pourcentage < 0 || pourcentage > 100) {
    throw new Error(`Pourcentage de remise hors bornes : ${pourcentage}`);
  }
  return Math.round(montant * (1 - pourcentage / 100));
}

/**
 * Pourcentage de remise à afficher sur un prix barré (« −25 % »).
 *
 * Arrondi à l'entier inférieur : mieux vaut annoncer 24 % et en donner 25 que
 * l'inverse. Renvoie 0 si le « prix barré » n'est pas réellement plus élevé,
 * pour qu'une donnée incohérente n'affiche pas une fausse promotion.
 */
export function remisePourcent(prixInitial: number, prixRemise: number): number {
  assertFcfa(prixInitial);
  assertFcfa(prixRemise);
  if (prixInitial <= 0 || prixRemise >= prixInitial) return 0;
  return Math.floor(((prixInitial - prixRemise) / prixInitial) * 100);
}

/**
 * Prix public suggéré à partir du prix de cession déclaré par le partenaire.
 *
 * Modèle de dépôt-vente (docs/01_CAHIER_DES_CHARGES.md § 4 bis) : le partenaire
 * dit ce qu'il veut toucher, Sen Marché ajoute sa marge et fixe le prix affiché.
 * Arrondi au multiple de 5 FCFA : au marché, on ne rend pas la monnaie sur 1 F.
 * C'est une *suggestion* — le prix public reste écrit par un gestionnaire.
 */
export function prixPublicSuggere(prixCession: number, tauxMargePourcent: number): number {
  assertFcfa(prixCession);
  if (tauxMargePourcent < 0 || tauxMargePourcent > 100) {
    throw new Error(`Taux de marge hors bornes : ${tauxMargePourcent}`);
  }
  return arrondiPiece(Math.round(prixCession * (1 + tauxMargePourcent / 100)));
}

/**
 * Montant à reverser au partenaire pour une ligne de commande.
 *
 * Toujours calculé sur le prix de cession **figé à la commande**
 * (`OrderItem.unitCostPrice`), jamais sur le prix public ni sur le prix de
 * cession courant : pour le frais, celui-ci change tous les jours et la
 * vendeuse doit toucher ce qui avait été convenu au moment de la vente.
 */
export function partPartenaire(prixCessionUnitaire: number, quantite: number): number {
  assertFcfa(prixCessionUnitaire);
  if (!Number.isInteger(quantite) || quantite < 0) {
    throw new Error(`Quantité invalide : ${quantite}`);
  }
  return prixCessionUnitaire * quantite;
}

/**
 * Marge Sen Marché sur une ligne : ce que paie le client − ce que touche le
 * partenaire. Conservée dans `PartnerOrder.margin` pour les statistiques.
 */
export function margeSenMarche(
  prixPublicUnitaire: number,
  prixCessionUnitaire: number,
  quantite: number,
): number {
  assertFcfa(prixPublicUnitaire);
  return prixPublicUnitaire * quantite - partPartenaire(prixCessionUnitaire, quantite);
}
