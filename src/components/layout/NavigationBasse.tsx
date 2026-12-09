import { Suspense } from 'react';

import { BarreBasse, BarreBasseSelonRoute } from '@/components/layout/BarreBasse';

/**
 * Barre basse, prête à être rendue d'avance.
 *
 * Le chemin courant n'existe que dans le navigateur (`usePathname`). Sans
 * frontière de suspension, il empêche Next de préparer la moindre coquille
 * statique pour une route dynamique comme `/produit/[slug]` — le build échoue.
 *
 * La solution n'est pas de cacher la barre en attendant : le repli affiche les
 * mêmes cinq entrées, simplement sans marque « page courante ». Celle-ci
 * s'ajoute dès que le navigateur a repris la main, sans décalage de mise en
 * page ni apparition tardive de la barre.
 */
export function NavigationBasse() {
  return (
    <Suspense fallback={<BarreBasse chemin={null} />}>
      <BarreBasseSelonRoute />
    </Suspense>
  );
}
