import { z } from 'zod';

/**
 * Règles du remplacement d'un article (tâche 3.20, décision 2.4).
 *
 * Module pur : testable sans base ni réseau.
 *
 * Trois règles, et la troisième est contrainte par les prestataires de
 * paiement :
 *  1. le client doit dire oui ; le silence ne vaut pas accord ;
 *  2. le remplacement doit être proposé **au même prix ou moins cher** ; on ne
 *     facture jamais un supplément sur une commande déjà payée ;
 *  3. la différence n'est remboursable que si le prestataire sait rembourser
 *     partiellement. **Wave ne rembourse qu'en totalité** (vérifié dans sa
 *     documentation) : sur une commande Wave, un remplacement moins cher
 *     laisserait un trop-perçu impossible à rendre automatiquement. Donc sur
 *     Wave, seul le remplacement **à prix égal** est proposable ; en dessous,
 *     c'est au gestionnaire d'annuler et de rembourser toute la commande.
 */

export const DELAI_REPONSE_REMPLACEMENT_MINUTES = 30;

export const propositionRemplacementSchema = z.object({
  orderItemId: z.string().min(1).max(64),
  productId: z.string().min(1).max(64).nullable(),
  name: z.string().trim().min(2).max(120),
  unitPrice: z.number().int().min(0).max(10_000_000),
  reason: z.string().trim().min(3).max(200),
});

export const decisionRemplacementSchema = z.object({
  replacementId: z.string().min(1).max(64),
  accepte: z.boolean(),
});

export type RefusProposition =
  | 'plus-cher' // on ne facture pas un supplément après paiement
  | 'difference-non-remboursable'; // Wave : pas de remboursement partiel

/**
 * Dit si une proposition est recevable, compte tenu du moyen de paiement.
 *
 * `null` = recevable.
 */
export function propositionRecevable(
  provider: string,
  prixOrigine: number,
  prixPropose: number,
): RefusProposition | null {
  if (prixPropose > prixOrigine) return 'plus-cher';
  if (prixPropose < prixOrigine && provider === 'WAVE') return 'difference-non-remboursable';
  return null;
}

/** Fenêtre de réponse laissée au client. */
export function fenetreReponse(
  proposeeLe: Date,
  maintenant: Date = new Date(),
): { ouverte: boolean; secondesRestantes: number; fermeA: Date } {
  const fermeA = new Date(proposeeLe.getTime() + DELAI_REPONSE_REMPLACEMENT_MINUTES * 60_000);
  const restant = Math.ceil((fermeA.getTime() - maintenant.getTime()) / 1000);
  return { ouverte: restant > 0, secondesRestantes: Math.max(0, restant), fermeA };
}

/** Statuts de commande où une proposition a encore un sens. */
export const STATUTS_PROPOSABLES = ['PAYEE', 'EN_PREPARATION'] as const;

export function propositionPossible(statut: string): boolean {
  return (STATUTS_PROPOSABLES as readonly string[]).includes(statut);
}

/** Écart brut avant ventilation éventuelle d'une remise sur le panier. */
export function ecartPreparation(
  subtotal: number,
  items: { unitPrice: number; quantity: number; removedAt: Date | null }[],
) {
  return Math.max(
    0,
    subtotal - items.reduce((s, i) => s + (i.removedAt ? 0 : i.unitPrice * i.quantity), 0),
  );
}
