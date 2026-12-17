import { z } from 'zod';

/**
 * Règles pures du remboursement (tâche 3.22).
 *
 * Aucun appel réseau, aucune base : ce fichier dit *ce qui est remboursable*,
 * et il est testé. Les décisions du 16 décembre (document 10) fixent le cadre :
 * tout remboursement part vers le **moyen de paiement d'origine**, pour le
 * **montant payé**. Aucun délai n'est écrit nulle part — personne ne l'a tranché.
 */

/** Statuts de commande qui autorisent un remboursement. */
export const STATUTS_REMBOURSABLES = [
  'PAYEE',
  'EN_PREPARATION',
  'EN_LIVRAISON',
  'LIVREE',
] as const;

/** Statuts après lesquels la marchandise n'a pas quitté l'entrepôt. */
export const STATUTS_AVANT_EXPEDITION = ['PAYEE', 'EN_PREPARATION'] as const;

export const LONGUEUR_MAX_MOTIF = 300;

export const demandeRemboursementSchema = z.object({
  orderId: z.string().min(1).max(64),
  motif: z.string().trim().min(3).max(LONGUEUR_MAX_MOTIF),
});

export type MotifRefus =
  | 'commande-introuvable'
  | 'statut-non-remboursable'
  | 'aucun-paiement'
  | 'deja-rembourse'
  | 'partiel-impossible'
  | 'destination-inconnue';

/** Une commande est-elle dans un état qui permet de rendre l'argent ? */
export function statutRemboursable(statut: string): boolean {
  return (STATUTS_REMBOURSABLES as readonly string[]).includes(statut);
}

/** La marchandise doit-elle revenir en stock après ce remboursement ? */
export function doitReapprovisionner(statutAvant: string): boolean {
  return (STATUTS_AVANT_EXPEDITION as readonly string[]).includes(statutAvant);
}

/**
 * Wave ne rembourse qu'en totalité.
 *
 * `POST /v1/checkout/sessions/:id/refund` ne prend aucun paramètre : il rend
 * l'intégralité du paiement. Un remboursement partiel sur Wave passerait par
 * l'API Payout, qui n'est pas intégrée — mieux vaut refuser clairement que
 * rendre une somme différente de celle qu'on a annoncée.
 */
export function montantAutorise(
  provider: string,
  montantPaye: number,
  montantDemande?: number,
): { ok: true; montant: number } | { ok: false; raison: MotifRefus } {
  const montant = montantDemande ?? montantPaye;
  if (!Number.isInteger(montant) || montant <= 0 || montant > montantPaye) {
    return { ok: false, raison: 'partiel-impossible' };
  }
  if (provider === 'WAVE' && montant !== montantPaye) {
    return { ok: false, raison: 'partiel-impossible' };
  }
  return { ok: true, montant };
}

/**
 * Numéro attendu par PayDunya : neuf chiffres, sans indicatif.
 *
 * `account_alias` veut « le numéro du bénéficiaire sans l'indicatif pays ».
 * Tout ce qui n'est pas un numéro sénégalais à neuf chiffres est refusé : un
 * déboursement se trompe une fois, et l'argent est parti chez quelqu'un d'autre.
 */
export function aliasPaydunya(telephone: string | null | undefined): string | null {
  if (!telephone) return null;
  const chiffres = telephone.replace(/\D/g, '');
  const national = chiffres.startsWith('221') ? chiffres.slice(3) : chiffres;
  return /^[0-9]{9}$/.test(national) ? national : null;
}
