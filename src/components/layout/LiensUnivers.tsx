import { Suspense } from 'react';

import { LiensSections, LiensSectionsSelonRoute } from '@/components/layout/LiensSections';

/**
 * Sections de l'en-tête, prêtes à être rendues d'avance.
 *
 * Même raison que `NavigationBasse` : lire le chemin courant pendant le rendu
 * interdit toute coquille statique. Le repli montre les mêmes liens sans la
 * marque « page courante ».
 */
export function LiensUnivers() {
  return (
    <Suspense fallback={<LiensSections chemin={null} />}>
      <LiensSectionsSelonRoute />
    </Suspense>
  );
}
