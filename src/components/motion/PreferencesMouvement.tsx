'use client';

import { useEffect } from 'react';

import {
  ATTRIBUT_MOUVEMENT_REDUIT,
  connexionReseau,
  economieDeDonnees,
} from '@/components/motion/mouvement';

/**
 * Pose `data-motion="reduced"` sur `<html>` quand le navigateur signale le mode
 * économie de données (règle n° 8 de CLAUDE.md).
 *
 * `prefers-reduced-motion` est une media query, donc gérable en CSS seul ;
 * `navigator.connection.saveData` n'en a pas d'équivalent et ne peut être lu
 * qu'en JS. Le traduire en attribut permet à tout le CSS de n'avoir qu'une
 * seule règle à écrire (voir `styles/animations.css`).
 *
 * Le réglage peut changer en cours de session : on suit l'événement `change`.
 * Ne rend rien — c'est un effet de bord assumé sur le document.
 */
export function PreferencesMouvement() {
  useEffect(() => {
    const connexion = connexionReseau();

    function appliquer() {
      const racine = document.documentElement;
      if (economieDeDonnees()) {
        racine.dataset.motion = ATTRIBUT_MOUVEMENT_REDUIT;
      } else {
        delete racine.dataset.motion;
      }
    }

    appliquer();
    connexion?.addEventListener?.('change', appliquer);
    return () => connexion?.removeEventListener?.('change', appliquer);
  }, []);

  return null;
}
