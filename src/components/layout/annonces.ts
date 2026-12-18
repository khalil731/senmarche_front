/**
 * Notifications temporaires (« toasts »), côté navigateur.
 *
 * Deux façons d'en montrer une :
 * - tout de suite : `notifier({ titre, texte, ton })` ;
 * - après un rechargement de page (connexion, déconnexion) :
 *   `annoncer({ cle, nom })` la garde dans `sessionStorage` et
 *   <Retour /> l'affiche au chargement suivant, traduite.
 */

export type Ton = 'succes' | 'info' | 'erreur';
export type Notification = { titre?: string; texte: string; ton?: Ton };
export type AnnonceDifferee = { cle: 'connexion' | 'deconnexion'; nom?: string };

export const EVENEMENT_NOTIFICATION = 'retour';
export const CLE_ANNONCE = 'flash';

export function notifier(notification: Notification | string) {
  window.dispatchEvent(new CustomEvent(EVENEMENT_NOTIFICATION, { detail: notification }));
}

export function annoncer(annonce: AnnonceDifferee) {
  try {
    sessionStorage.setItem(CLE_ANNONCE, JSON.stringify(annonce));
  } catch {
    // Navigation privée sans stockage : on se passe de la notification.
  }
}
