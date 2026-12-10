'use client';

import { useTranslations } from 'next-intl';

import { nombreArticles } from '@/features/panier/lignes';
import { usePanier, usePanierPret } from '@/features/panier/store';

/**
 * Pastille de comptage sur l'icône panier de l'en-tête.
 *
 * Le « compteur qui saute » de l'ajout au panier (design system § 5) : la
 * pastille est remontée à chaque ajout via sa `key`, ce qui redémarre
 * l'animation CSS. Sans ce changement de clé, poser la même classe sur un
 * élément qui existe déjà ne rejouerait rien.
 *
 * Au-delà de 99, on affiche « 99+ » : trois chiffres feraient sortir la
 * pastille de l'icône sur un écran de 360 px.
 */
const AFFICHAGE_MAX = 99;

export function CompteurPanier() {
  const t = useTranslations('navigation');
  const lignes = usePanier((etat) => etat.lignes);
  const ajouts = usePanier((etat) => etat.ajouts);

  // Le panier est relu depuis `localStorage` après le montage : avant ça, le
  // compteur mentirait (voir `usePanierPret`).
  const pret = usePanierPret();

  const articles = nombreArticles(lignes);
  if (!pret || articles === 0) return null;

  return (
    <>
      <span
        key={ajouts}
        aria-hidden
        className="anim-saut absolute -top-0.5 -right-0.5 min-w-5 rounded-pill bg-piment px-1 text-center text-[11px] leading-5 font-extrabold text-white"
      >
        {articles > AFFICHAGE_MAX ? `${AFFICHAGE_MAX}+` : articles}
      </span>
      {/* La pastille est décorative pour les lecteurs d'écran (un nombre nu ne
          veut rien dire) ; le compte leur est donné en toutes lettres, et
          annoncé à chaque changement. */}
      <span aria-live="polite" className="sr-only">
        {t('panierArticles', { nombre: articles })}
      </span>
    </>
  );
}
