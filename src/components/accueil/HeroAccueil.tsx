import { Link } from '@/i18n/navigation';

import { CookingPot, ShoppingBasket } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { MotifWax } from '@/components/motion/MotifWax';
import { TitreAnime } from '@/components/motion/TitreAnime';
import { MascotteMarche } from '@/components/accueil/MascotteMarche';
import { navigationPrincipale } from '@/features/navigation/liens';

const LIEN_MARCHE = navigationPrincipale.find((lien) => lien.icone === 'marche')!.href;
const LIEN_CUISINE = navigationPrincipale.find((lien) => lien.icone === 'cuisine')!.href;

/**
 * Héros de l'accueil : dégradé de l'univers, motifs wax animés en continu,
 * titre lettre par lettre, deux actions principales (design system § 5).
 *
 * Deux couches de motif à des échelles et des vitesses différentes : c'est ce
 * qui donne la profondeur de la parallaxe sans la moindre image à télécharger.
 * Les disques qui flottent par-dessus sont de simples aplats translucides —
 * là encore, aucun octet de réseau.
 */
export async function HeroAccueil() {
  const t = await getTranslations('accueil');

  return (
    <section
      className="shadow-theme relative isolate overflow-hidden rounded-card px-6 py-12 text-white sm:px-10 sm:py-16"
      style={{ background: 'var(--hero-gradient)' }}
    >
      <MotifWax cle="hero-fond" echelle={1.6} dureeSecondes={90} className="text-white/15" />
      <MotifWax cle="hero-avant" echelle={0.7} dureeSecondes={45} className="text-white/10" />

      {/* Décor : les disques flottent à des tempos différents. */}
      <span
        aria-hidden="true"
        className="anim-flottement absolute -top-10 -right-12 size-44 rounded-pill bg-white/10"
        style={{ '--duree': '11s', '--amplitude': '20px' } as React.CSSProperties}
      />
      <span
        aria-hidden="true"
        className="anim-flottement absolute right-16 -bottom-16 size-32 rounded-pill bg-soleil/25"
        style={{ '--duree': '8s', '--delai': '1.2s', '--amplitude': '14px' } as React.CSSProperties}
      />

      <div className="relative flex items-center justify-between gap-3">
        <div className="max-w-2xl">
          <p className="anim-apparition text-sm font-semibold tracking-wide uppercase opacity-90">
            {t('salutation')}
          </p>

          <h1 className="mt-2 font-display text-4xl font-extrabold sm:text-6xl">
            <TitreAnime texte={t('titre')} />
          </h1>

          <p
            className="anim-apparition mt-1 font-display text-xl font-semibold sm:text-2xl"
            style={{ '--rang': 4 } as React.CSSProperties}
          >
            {t('promesse')}
          </p>
          <p
            className="anim-apparition mt-4 max-w-prose text-sm opacity-95 sm:text-base"
            style={{ '--rang': 6 } as React.CSSProperties}
          >
            {t('accroche')}
          </p>

        {/* Règle n° 7 : chaque action porte un pictogramme **et** son mot,
            sur une cible d'au moins 48 px. */}
          <div
            className="anim-apparition mt-7 flex flex-wrap gap-3"
            style={{ '--rang': 8 } as React.CSSProperties}
          >
            <Link
              href={LIEN_CUISINE}
              className="touch-48 inline-flex items-center gap-2 rounded-pill bg-white px-6 font-display text-base font-extrabold text-primary transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:hover:-translate-y-0.5"
            >
              <CookingPot aria-hidden className="size-6" strokeWidth={2.2} />
              {t('actionCuisine')}
            </Link>

            <Link
              href={LIEN_MARCHE}
              className="touch-48 inline-flex items-center gap-2 rounded-pill border-2 border-white/70 px-6 font-display text-base font-extrabold text-white transition-colors duration-(--dur-micro) hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ShoppingBasket aria-hidden className="size-6" strokeWidth={2.2} />
              {t('actionMarche')}
            </Link>
          </div>
          <div className="mt-3 flex justify-end md:hidden">
            <MascotteMarche libelle={t('mascotteAlt')} className="size-16 sm:size-20" />
          </div>
        </div>
        <div className="hidden md:block">
          <MascotteMarche libelle={t('mascotteAlt')} />
        </div>
      </div>
    </section>
  );
}
