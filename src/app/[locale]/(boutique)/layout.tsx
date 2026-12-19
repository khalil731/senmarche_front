import { Suspense } from 'react';

import { getTranslations } from 'next-intl/server';

import { BoutonWhatsApp } from '@/components/layout/BoutonWhatsApp';
import { EnteteSite } from '@/components/layout/EnteteSite';
import { IntroSite } from '@/components/motion/IntroSite';
import { NavigationBasse } from '@/components/layout/NavigationBasse';
import { PiedDePage } from '@/components/layout/PiedDePage';
import { UniversSelonRoute } from '@/components/layout/UniversSelonRoute';

/**
 * Habillage commun à toutes les pages boutique (tâche 1.1).
 *
 * L'administration, l'espace vendeur et l'espace livreur auront leur propre
 * groupe de routes : ni la barre basse ni l'aide WhatsApp n'y ont leur place.
 *
 * `pb-24 md:pb-0` : sur téléphone, la barre basse est en `fixed` et
 * recouvrirait le bas du contenu sans cette réserve.
 */
export default async function LayoutBoutique({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('navigation');

  return (
    <>
      {/* Intro animée, une fois par session : le nom s'écrit, le rideau se lève. */}
      <IntroSite />

      {/* Suspension : ce composant lit le chemin courant, ce qui empêcherait
          sinon de préparer la coquille des routes dynamiques. Il ne rend rien,
          donc le repli est vide et il n'y a aucun décalage à l'écran. */}
      <Suspense fallback={null}>
        <UniversSelonRoute />
      </Suspense>

      {/* Évitement : premier élément focusable de la page, pour ne pas avoir à
          traverser l'en-tête au clavier à chaque navigation. */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-pill focus:bg-primary focus:px-4 focus:py-3 focus:font-semibold focus:text-primary-foreground"
      >
        {t('allerAuContenu')}
      </a>

      <EnteteSite />

      <main id="contenu" className="flex-1 pb-24 md:pb-0">
        {children}
      </main>

      <PiedDePage />
      <NavigationBasse />
      <BoutonWhatsApp />
    </>
  );
}
