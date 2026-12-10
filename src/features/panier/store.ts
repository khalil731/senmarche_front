/**
 * Panier côté navigateur (socle de la tâche 1.4).
 *
 * Le store ne contient aucune règle : il délègue tout à `lignes.ts` et ne fait
 * que tenir l'état et le persister. La tâche 2.5 remplacera `persist` par une
 * synchronisation serveur et une fusion à la connexion ; d'ici là, le panier
 * survit à un rechargement, ce qui est le minimum attendu sur un réseau qui
 * coupe.
 */
import { useSyncExternalStore } from 'react';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import {
  ajouterLigne,
  definirQuantite,
  type LignePanier,
  retirerLigne,
} from '@/features/panier/lignes';

/** Version du format persisté : à incrémenter si la forme d'une ligne change. */
const VERSION_STOCKAGE = 1;

export const CLE_STOCKAGE_PANIER = 'sen-marche:panier';

type EtatPanier = {
  lignes: LignePanier[];
  /**
   * Compteur d'ajouts depuis le chargement de la page.
   *
   * Sert au seul rebond de la pastille de l'en-tête : s'abonner à `lignes` ne
   * suffit pas, puisque remettre la même quantité (par exemple en retirant puis
   * rajoutant) ne changerait pas la valeur affichée et n'animerait rien. Ce
   * compteur, lui, bouge à chaque geste d'ajout — c'est bien le geste que
   * l'animation accuse réception.
   */
  ajouts: number;
  ajouter: (article: Omit<LignePanier, 'quantite'>, quantite?: number) => void;
  definirQuantite: (produitId: string, quantite: number) => void;
  retirer: (produitId: string) => void;
  vider: () => void;
};

export const usePanier = create<EtatPanier>()(
  persist(
    (set) => ({
      lignes: [],
      ajouts: 0,
      ajouter: (article, quantite = 1) =>
        set((etat) => ({
          lignes: ajouterLigne(etat.lignes, article, quantite),
          ajouts: etat.ajouts + 1,
        })),
      definirQuantite: (produitId, quantite) =>
        set((etat) => ({ lignes: definirQuantite(etat.lignes, produitId, quantite) })),
      retirer: (produitId) => set((etat) => ({ lignes: retirerLigne(etat.lignes, produitId) })),
      vider: () => set({ lignes: [] }),
    }),
    {
      name: CLE_STOCKAGE_PANIER,
      version: VERSION_STOCKAGE,
      /**
       * `ajouts` n'est pas persisté : au rechargement suivant, la pastille ne
       * doit pas rejouer son rebond pour un ajout fait la veille.
       */
      partialize: (etat) => ({ lignes: etat.lignes }),
    },
  ),
);

/**
 * Le panier a-t-il fini d'être relu depuis `localStorage` ?
 *
 * Tant que la réponse est non, l'état en mémoire est le panier vide : afficher
 * un compteur à ce moment-là donnerait « 0 » pendant une frame, puis la vraie
 * valeur. Pire, le serveur rend forcément « vide » (il n'a pas accès au stockage
 * du navigateur) : annoncer un autre nombre à la première passe client ferait
 * échouer l'hydratation.
 *
 * `useSyncExternalStore` plutôt qu'un `setState` dans un effet (déconseillé par
 * React 19) : la réhydratation de `persist` est exactement ce que ce hook sait
 * écouter — un système extérieur à React.
 */
export function usePanierPret(): boolean {
  return useSyncExternalStore(
    (notifier) => usePanier.persist.onFinishHydration(notifier),
    () => usePanier.persist.hasHydrated(),
    () => false,
  );
}
