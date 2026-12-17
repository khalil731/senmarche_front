/**
 * Annulation par le client dans les dix minutes (tâche 3.19).
 *
 * Décision du 16 décembre : « le client peut annuler dans les 10 minutes
 * suivant le paiement ». Règles pures, donc testables — et une seule source
 * pour le bouton, le compte à rebours et le contrôle serveur.
 *
 * Le départ du délai est l'**heure du paiement vérifié**, pas la création de la
 * commande : une commande peut attendre son paiement, et le client n'a pas à
 * perdre ses dix minutes pendant ce temps.
 */

export const DELAI_ANNULATION_MINUTES = 10;
export const DELAI_ANNULATION_MS = DELAI_ANNULATION_MINUTES * 60_000;

/** Seul un paiement encaissé et non encore préparé peut être annulé par le client. */
export const STATUT_ANNULABLE_CLIENT = 'PAYEE';

export type FenetreAnnulation = {
  ouverte: boolean;
  /** Secondes restantes, jamais négatives : sert au compte à rebours. */
  secondesRestantes: number;
  /** Instant de fermeture, pour l'afficher ou le recalculer côté client. */
  fermeA: Date | null;
};

export function fenetreAnnulation(
  payeeLe: Date | string | null | undefined,
  maintenant: Date = new Date(),
): FenetreAnnulation {
  if (!payeeLe) return { ouverte: false, secondesRestantes: 0, fermeA: null };
  const debut = payeeLe instanceof Date ? payeeLe : new Date(payeeLe);
  if (Number.isNaN(debut.getTime())) return { ouverte: false, secondesRestantes: 0, fermeA: null };

  const fermeA = new Date(debut.getTime() + DELAI_ANNULATION_MS);
  const restantMs = fermeA.getTime() - maintenant.getTime();
  return {
    ouverte: restantMs > 0,
    secondesRestantes: Math.max(0, Math.ceil(restantMs / 1000)),
    fermeA,
  };
}

/** Le client a-t-il le droit d'annuler cette commande, maintenant ? */
export function annulationClientPossible(
  statut: string,
  payeeLe: Date | string | null | undefined,
  maintenant: Date = new Date(),
): boolean {
  if (statut !== STATUT_ANNULABLE_CLIENT) return false;
  return fenetreAnnulation(payeeLe, maintenant).ouverte;
}
