import { Link } from '@/i18n/navigation';

import { ArrowRight, ChevronDown, CookingPot, ShoppingBasket } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { MotifWax } from '@/components/motion/MotifWax';

const QUESTIONS = ['1', '2', '3', '4', '5'] as const;

/**
 * Questions fréquentes (accordéon natif `<details>` : clavier et lecteurs
 * d'écran sans une ligne de JS), puis l'appel final.
 */
export async function FaqAccueil() {
  const t = await getTranslations('accueil');

  return (
    <>
      <section
        aria-labelledby="titre-faq"
        className="mt-14 grid gap-6 sm:mt-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-12"
      >
        <div data-reveal>
          <h2
            id="titre-faq"
            className="font-display text-[clamp(1.7rem,5vw,2.6rem)] leading-tight font-extrabold"
          >
            {t('faq.titre')}
          </h2>
          <Link
            href="/aide"
            className="touch-48 mt-3 inline-flex items-center gap-2 font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('faq.lien')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
        <div className="grid gap-3">
          {QUESTIONS.map((n, rang) => (
            <details
              key={n}
              data-reveal
              className="faq-item group rounded-card border border-border bg-background open:bg-soft/50"
              style={{ '--rang': rang } as React.CSSProperties}
            >
              <summary className="touch-48 flex cursor-pointer items-center justify-between gap-4 rounded-card px-5 py-4 font-display text-base font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:text-lg">
                {t(`faq.q${n}`)}
                <span className="faq-chevron flex size-9 shrink-0 items-center justify-center rounded-pill bg-soft text-primary">
                  <ChevronDown aria-hidden className="size-5" />
                </span>
              </summary>
              <p className="px-5 pb-5 leading-relaxed text-muted-foreground">{t(`faq.r${n}`)}</p>
            </details>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="titre-final"
        data-reveal
        className="hero-sen relative isolate mt-14 overflow-hidden rounded-[28px] px-6 py-12 text-center text-white sm:mt-20 sm:rounded-[36px] sm:py-16"
      >
        <MotifWax cle="final" echelle={1.1} dureeSecondes={80} className="text-white/[0.08]" />
        <span
          aria-hidden="true"
          className="hero-lueur top-1/2 left-1/2 size-80 -translate-x-1/2 -translate-y-1/2 bg-soleil/30"
        />
        <div className="relative mx-auto max-w-2xl">
          <h2
            id="titre-final"
            className="font-display text-[clamp(2rem,6vw,3.5rem)] leading-tight font-extrabold"
          >
            {t('final.titre')}
          </h2>
          <p className="mt-3 text-lg opacity-90">{t('final.texte')}</p>
          <div className="mt-8 flex flex-col justify-center gap-3 min-[420px]:flex-row">
            <Link
              href="/marche"
              className="brillance touch-48 inline-flex items-center justify-center gap-2 rounded-pill bg-soleil px-7 font-display text-base font-extrabold text-nuit focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ShoppingBasket aria-hidden className="size-6" />
              {t('actionMarche')}
            </Link>
            <Link
              href="/je-cuisine"
              className="touch-48 inline-flex items-center justify-center gap-2 rounded-pill px-7 font-display text-base font-extrabold text-white ring-2 ring-white/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <CookingPot aria-hidden className="size-6" />
              {t('actionCuisine')}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
