'use client';

import { usePathname } from '@/i18n/navigation';
import { useEffect } from 'react';

import { authClient } from '@/lib/auth-client';
import { universDepuisChemin } from '@/features/navigation/liens';

/**
 * Applique l'univers courant sur `<html data-universe>`.
 *
 * L'attribut est posé sur `<html>` et non sur un conteneur, pour que l'en-tête,
 * la barre basse et le fond changent de couleur ensemble quand on entre dans
 * l'univers Beauté (règle n° 6 : la couleur ne vient que des tokens).
 *
 * `data-gender` suit le profil Better Auth (ou la préférence locale pendant
 * l'onboarding) ; les tokens CSS appliquent alors le thème Beauté adapté.
 *
 * Ne rend rien — c'est un effet de bord assumé sur le document.
 */
export function UniversSelonRoute() {
  const chemin = usePathname();

  useEffect(() => {
    document.documentElement.dataset.universe = universDepuisChemin(chemin);
  }, [chemin]);

  useEffect(() => {
    const appliquerGenre = (genre: string | null | undefined) => {
      if (genre !== 'F' && genre !== 'M' && genre !== 'X') return;
      const valeur = genre.toLowerCase();
      document.documentElement.dataset.gender = valeur;
      window.localStorage.setItem('senmarche:genre', valeur);
    };

    const preference = window.localStorage.getItem('senmarche:genre');
    if (preference) appliquerGenre(preference.toUpperCase());

    void authClient
      .getSession()
      .then(({ data }) => appliquerGenre(data?.user.gender))
      .catch(() => undefined);
  }, []);

  return null;
}
