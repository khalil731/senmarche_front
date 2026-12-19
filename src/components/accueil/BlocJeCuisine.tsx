import { Link } from '@/i18n/navigation';

import { ArrowRight, Check, Clock, CookingPot } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { MotifWax } from '@/components/motion/MotifWax';
import { platVedette } from '@/features/catalog/accueil';

/**
 * Mise en avant de « Je cuisine… » : le plat vedette à gauche, ses
 * ingrédients qui arrivent un à un et se cochent, comme dans la vraie liste.
 * Les ingrédients viennent de la base (produits publics seulement).
 */
export async function BlocJeCuisine() {
  const [t, plat] = await Promise.all([getTranslations('accueil.cuisine'), platVedette()]);
  if (!plat) return null;

  return (
    <section
      aria-labelledby="titre-je-cuisine"
      className="relative isolate mt-14 overflow-hidden rounded-[28px] bg-sable sm:mt-20 sm:rounded-[36px]"
    >
      <MotifWax cle="cuisine" echelle={1.2} dureeSecondes={120} className="text-primary/[0.06]" />
      <div className="relative grid items-center gap-8 p-5 sm:p-10 lg:grid-cols-2 lg:gap-12 lg:p-14">
        <div data-reveal="gauche" className="min-w-0">
          <p className="inline-flex items-center gap-2 rounded-pill bg-background px-3 py-1.5 text-xs font-bold tracking-wide text-primary uppercase sm:text-sm">
            <CookingPot aria-hidden className="size-4" />
            {t('surtitre')}
          </p>
          <h2
            id="titre-je-cuisine"
            className="mt-4 font-display text-[clamp(1.7rem,5vw,2.75rem)] leading-[1.05] font-extrabold tracking-tight"
          >
            {t('titre')}
          </h2>
          <p className="mt-4 max-w-xl leading-relaxed text-muted-foreground">{t('texte')}</p>

          <div className="mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap">
            <Link
              href={`/je-cuisine/${plat.slug}`}
              className="touch-48 shadow-theme inline-flex items-center justify-center gap-2 rounded-pill bg-primary px-6 font-display font-extrabold text-primary-foreground transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:hover:-translate-y-0.5"
            >
              <CookingPot aria-hidden className="size-5" />
              {t('action')} · {plat.nom}
            </Link>
            <Link
              href="/je-cuisine"
              className="touch-48 inline-flex items-center justify-center gap-2 rounded-pill border-2 border-primary/25 bg-background px-6 font-display font-bold text-primary transition-colors duration-(--dur-micro) hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t('tousLesPlats')}
              <ArrowRight aria-hidden className="size-5" />
            </Link>
          </div>
        </div>

        <div data-reveal="droite" className="relative mx-auto w-full max-w-[520px]">
          <div className="shadow-theme relative overflow-hidden rounded-card bg-background p-4 sm:p-5">
            <div className="flex items-center gap-4">
              {plat.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={plat.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="size-20 shrink-0 rounded-2xl object-cover sm:size-24"
                />
              ) : null}
              <div className="min-w-0">
                <p className="font-display text-lg leading-tight font-extrabold sm:text-xl">
                  {t('ingredients', { plat: plat.nom })}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
                  <Clock aria-hidden className="size-4" />
                  {t('duree', { minutes: plat.minutes })}
                </p>
              </div>
            </div>

            <ul className="mt-4 grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
              {plat.ingredients.map((ingredient, rang) => (
                <li
                  key={ingredient.nom}
                  className="ingredient-anime ingredient-puce flex items-center gap-2.5 rounded-2xl border border-border bg-teranga p-2 pr-3"
                  style={{ '--rang': rang } as React.CSSProperties}
                >
                  {ingredient.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={ingredient.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-10 shrink-0 rounded-xl object-cover"
                    />
                  ) : (
                    <span className="size-10 shrink-0 rounded-xl bg-soft" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                    {ingredient.nom}
                  </span>
                  <span className="coche flex size-6 shrink-0 items-center justify-center rounded-pill bg-primary text-primary-foreground">
                    <Check aria-hidden className="size-4" strokeWidth={3} />
                    <span className="sr-only">{t('ajoute')}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
