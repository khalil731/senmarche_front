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
 * Part du partenaire sur une vente : prix de vente − commission Sen Marché.
 * Voir docs/04_ARCHITECTURE_TECHNIQUE.md § 11 (reversements).
 */
export function partPartenaire(montantVente: number, commissionPourcent: number): number {
  assertFcfa(montantVente);
  return montantVente - Math.round(montantVente * (commissionPourcent / 100));
}
