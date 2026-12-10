'use client';

import { usePathname } from '@/i18n/navigation';
import { useEffect } from 'react';

import { universDepuisChemin } from '@/features/navigation/liens';

/**
 * Applique l'univers courant sur `<html data-universe>`.
 *
 * L'attribut est posé sur `<html>` et non sur un conteneur, pour que l'en-tête,
 * la barre basse et le fond changent de couleur ensemble quand on entre dans
 * l'univers Beauté (règle n° 6 : la couleur ne vient que des tokens).
 *
 * `data-gender` reste à `x` (thème sable/or neutre) : le genre vient du profil,
 * en sprint 2. La transition animée en cercle depuis le bouton cliqué est la
 * tâche 1.2 ; ici c'est un simple fondu de couleurs, piloté en CSS.
 *
 * Ne rend rien — c'est un effet de bord assumé sur le document.
 */
export function UniversSelonRoute() {
  const chemin = usePathname();

  useEffect(() => {
    document.documentElement.dataset.universe = universDepuisChemin(chemin);
  }, [chemin]);

  return null;
}
