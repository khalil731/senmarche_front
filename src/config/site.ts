/**
 * Source unique du nom, des contacts et des paramètres métier de Sen Marché.
 * Aucun de ces littéraux ne doit être recopié ailleurs dans le code.
 */

export const site = {
  nom: 'Sen Marché',
  promesse: 'Le marché dans ta poche',
  accroche: 'Ton plat, tes ingrédients, livrés.',
  url: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '',
  devise: 'FCFA',
  paysIso: 'SN',
} as const;

/** Fidélité « Teranga Points » — cahier des charges § 7. Surchargeable par l'admin (table Setting). */
export const fidelite = {
  /** 1 point par tranche de 100 FCFA payés, hors frais de livraison. */
  fcfaParPoint: 100,
  bonusPremiereCommande: 50,
  bonusAvis: 10,
  bonusParrainage: 100,
  /** 100 points = 500 FCFA de réduction. */
  conversion: { points: 100, reductionFcfa: 500 },
  /** Niveaux sur 12 mois glissants. */
  niveaux: [
    { tier: 'BRONZE', seuil: 0 },
    { tier: 'ARGENT', seuil: 2_000 },
    { tier: 'OR', seuil: 6_000 },
    { tier: 'DIAMANT', seuil: 15_000 },
  ],
} as const;

/** Commande — architecture § 4. */
export const commande = {
  /** Une commande non payée au-delà de ce délai est annulée et le stock libéré. */
  expirationPaiementMinutes: 30,
  /** Code à donner au livreur à la réception. */
  longueurCodeLivraison: 4,
} as const;

/** Limitation de débit de l'OTP — architecture § 5. */
export const otp = {
  maxSmsParFenetre: 3,
  fenetreMinutes: 10,
  longueurCode: 6,
  validiteMinutes: 5,
} as const;

export const locales = ['fr', 'wo'] as const;
export const localeParDefaut = 'fr' satisfies (typeof locales)[number];
export type Locale = (typeof locales)[number];
