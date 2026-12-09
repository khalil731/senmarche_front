'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { mouvementReduit } from '@/components/motion/mouvement';

/**
 * Flèches de défilement d'un carrousel — le seul morceau qui a besoin de JS.
 *
 * La piste elle-même est rendue côté serveur (règle n° 10) : ces boutons la
 * retrouvent par son `id` plutôt que par une `ref`, ce qui évite de faire
 * basculer toute la liste de cartes en composant client.
 *
 * Cachées sur téléphone : là, on fait défiler au doigt. Elles ne sont donc
 * jamais le seul moyen d'accéder au contenu — au clavier, la tabulation passe
 * de carte en carte et le navigateur fait défiler la piste lui-même.
 */
export function FlechesCarrousel({ idPiste }: { idPiste: string }) {
  const t = useTranslations('accueil');

  function defiler(sens: 1 | -1) {
    const piste = document.getElementById(idPiste);
    if (!piste) return;

    // Presque une largeur d'écran : il reste une carte visible comme repère.
    const pas = piste.clientWidth * 0.8;
    piste.scrollBy({ left: sens * pas, behavior: mouvementReduit() ? 'auto' : 'smooth' });
  }

  return (
    <div className="pointer-events-none absolute inset-0 hidden items-center justify-between md:flex">
      <Fleche sens={-1} libelle={t('precedent')} onClick={() => defiler(-1)} />
      <Fleche sens={1} libelle={t('suivant')} onClick={() => defiler(1)} />
    </div>
  );
}

function Fleche({
  sens,
  libelle,
  onClick,
}: {
  sens: 1 | -1;
  libelle: string;
  onClick: () => void;
}) {
  const Icone = sens === 1 ? ChevronRight : ChevronLeft;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={libelle}
      className={`touch-48 shadow-theme pointer-events-auto flex items-center justify-center rounded-pill border border-border bg-background text-foreground transition-colors duration-(--dur-micro) hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        sens === 1 ? '-mr-3' : '-ml-3'
      }`}
    >
      <Icone aria-hidden className="size-6" strokeWidth={2.4} />
    </button>
  );
}
