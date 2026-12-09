/**
 * Compte à rebours des ventes flash (tâche 1.2, cahier des charges § 6).
 *
 * Logique pure et testable : le composant client ne fait que rafraîchir
 * l'affichage chaque seconde. La vente elle-même se termine côté serveur
 * (`FlashSale.endsAt`) — un rebours à zéro dans le navigateur n'autorise ni
 * n'interdit rien, c'est de l'information.
 */

export type ResteRebours = {
  jours: number;
  heures: number;
  minutes: number;
  secondes: number;
  /** Vrai dès que l'échéance est atteinte ou dépassée. */
  termine: boolean;
};

const SECONDE = 1000;
const MINUTE = 60 * SECONDE;
const HEURE = 60 * MINUTE;
const JOUR = 24 * HEURE;

/**
 * Découpe une durée en jours / heures / minutes / secondes.
 * Une durée négative est ramenée à zéro : l'horloge du téléphone peut être en
 * avance sur le serveur, et un rebours ne doit jamais afficher de négatif.
 */
export function decomposerReste(millisecondes: number): ResteRebours {
  const reste = Math.max(0, millisecondes);

  return {
    jours: Math.floor(reste / JOUR),
    heures: Math.floor((reste % JOUR) / HEURE),
    minutes: Math.floor((reste % HEURE) / MINUTE),
    secondes: Math.floor((reste % MINUTE) / SECONDE),
    termine: reste <= 0,
  };
}

/** Temps restant jusqu'à une échéance (date ou ISO 8601 venue du serveur). */
export function resteJusqua(fin: Date | string, maintenant: number = Date.now()): ResteRebours {
  const echeance = typeof fin === 'string' ? Date.parse(fin) : fin.getTime();
  if (Number.isNaN(echeance)) return decomposerReste(0);
  return decomposerReste(echeance - maintenant);
}

/** Deux chiffres, pour que l'horloge ne change pas de largeur à chaque seconde. */
export function deuxChiffres(valeur: number): string {
  return String(Math.min(99, Math.max(0, Math.trunc(valeur)))).padStart(2, '0');
}
