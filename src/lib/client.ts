'use client';

import { useSyncExternalStore } from 'react';

/** Rien à écouter : la valeur ne change pas après le montage. */
const SANS_ABONNEMENT = () => () => {};

/**
 * Lit une valeur qui n'existe que dans le navigateur, sans casser l'hydratation.
 *
 * Cas typique : « ce téléphone a-t-il une voix de synthèse ? ». Le serveur ne
 * peut pas le savoir, donc il rend `valeurServeur` ; le client rend la vraie
 * valeur dès la première passe.
 *
 * `useSyncExternalStore` et non un `useEffect` qui appellerait `setState` :
 * React 19 déconseille le second (règle `react-hooks/set-state-in-effect`), car
 * il provoque un second rendu en cascade. Ici, le bon rendu arrive du premier
 * coup côté client.
 *
 * `lireClient` doit rendre une valeur comparable par `Object.is` — un booléen,
 * un nombre, une chaîne. Un objet reconstruit à chaque appel bouclerait à
 * l'infini.
 */
export function useValeurClient<T>(lireClient: () => T, valeurServeur: T): T {
  return useSyncExternalStore(SANS_ABONNEMENT, lireClient, () => valeurServeur);
}
