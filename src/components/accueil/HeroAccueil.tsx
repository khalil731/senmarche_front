import { Link } from '@/i18n/navigation';

import { BadgeCheck, CookingPot, MapPin, ShieldCheck, ShoppingBasket, Smartphone, Store } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { MotifWax } from '@/components/motion/MotifWax';
import { TitreAnime } from '@/components/motion/TitreAnime';

import { navigationPrincipale } from '@/features/navigation/liens';

const LIEN_MARCHE = navigationPrincipale.find((lien) => lien.icone === 'marche')!.href;
const LIEN_CUISINE = navigationPrincipale.find((lien) => lien.icone === 'cuisine')!.href;

/** Bulles de produits autour de la photo : position, taille, tempo. */
const BULLES = [
  { src: '/produits/tomate.jpg', style: { top: '2%', left: '8%', '--taille': '22%', '--duree': '7s' } },
  { src: '/produits/thiof.jpg', style: { top: '-2%', right: '14%', '--taille': '20%', '--duree': '8.5s', '--inclinaison': '4deg' } },
  { src: '/produits/mangue.jpg', style: { top: '38%', right: '-4%', '--taille': '19%', '--duree': '6.5s' } },
  { src: '/produits/bissap.jpg', style: { bottom: '2%', right: '12%', '--taille': '21%', '--duree': '9s', '--inclinaison': '-4deg' } },
  { src: '/produits/piment.jpg', style: { bottom: '6%', left: '4%', '--taille': '17%', '--duree': '7.5s' } },
  { src: '/produits/oignon.jpg', style: { top: '40%', left: '-6%', '--taille': '16%', '--duree': '8s' } },
] as const;

/**
 * Héros de l'accueil (refonte du 18 déc.).
 *
 * À gauche : salutation, nom, phrase dont le dernier mot défile, deux actions
 * et trois preuves. À droite : la vendeuse du marché dans un médaillon, deux
 * anneaux qui tournent en sens contraire et six bulles de produits qui
 * apparaissent puis flottent, chacune à son tempo.
 *
 * Tout le mouvement est en CSS (`styles/accueil.css`) : aucun script, et
 * rien ne bouge si l'utilisateur a demandé moins d'animations ou économise
 * ses données. Les images sont des fichiers de 300 à 400 px déjà présents
 * dans `public/`, la photo principale est la seule chargée en priorité.
 */
export async function HeroAccueil() {
  const t = await getTranslations('accueil');
  const mots = ['m1', 'm2', 'm3', 'm4', 'm5'] as const;

  return (
    <section
      aria-labelledby="hero-titre"
      className="hero-sen relative isolate overflow-hidden rounded-[28px] text-white shadow-theme sm:rounded-[36px]"
    >
      <MotifWax cle="hero-fond" echelle={1.6} dureeSecondes={90} className="text-white/[0.07]" />
      <span
        aria-hidden="true"
        className="hero-lueur -top-24 -left-20 size-72 bg-soleil/40"
        style={{ '--duree': '10s' } as React.CSSProperties}
      />
      <span
        aria-hidden="true"
        className="hero-lueur -right-24 -bottom-28 size-96 bg-vert-vif/60"
        style={{ '--duree': '12s', '--delai': '2s' } as React.CSSProperties}
      />

      <div className="relative grid items-center gap-8 px-5 pt-8 pb-10 sm:px-10 sm:pt-12 md:grid-cols-[1.1fr_1fr] md:gap-6 md:py-14 lg:px-14 lg:py-16">
        <div className="min-w-0">
          <p className="anim-apparition inline-flex items-center gap-2 rounded-pill bg-white/12 px-3 py-1.5 text-xs font-bold tracking-wide uppercase ring-1 ring-white/25 backdrop-blur sm:text-sm">
            <span className="relative flex size-2.5 text-soleil">
              <span className="point-dakar size-2.5 rounded-pill bg-soleil" />
            </span>
            {t('hero.badge')}
          </p>

          <p
            className="anim-apparition mt-5 text-sm font-semibold tracking-wide uppercase opacity-85"
            style={{ '--rang': 1 } as React.CSSProperties}
          >
            {t('salutation')}
          </p>

          <h1
            id="hero-titre"
            className="mt-1 font-display text-[clamp(2.6rem,9vw,4.75rem)] leading-[0.95] font-extrabold tracking-tight"
          >
            <TitreAnime texte={t('titre')} />
          </h1>

          <p
            className="anim-apparition mt-4 font-display text-[clamp(1.2rem,4.4vw,1.85rem)] leading-tight font-bold"
            style={{ '--rang': 6 } as React.CSSProperties}
          >
            <span className="sr-only">{t('hero.phraseComplete')}</span>
            <span aria-hidden="true">
              {t('hero.avantMots')}{' '}
              <span className="mots-tournants text-soleil">
                <span className="mots-tournants-piste">
                  {mots.map((cle) => (
                    <span key={cle}>{t(`hero.mots.${cle}`)}</span>
                  ))}
                  <span>{t('hero.mots.m1')}</span>
                </span>
              </span>
            </span>
          </p>

          <p
            className="anim-apparition mt-4 max-w-xl text-[0.95rem] leading-relaxed opacity-90 sm:text-base"
            style={{ '--rang': 8 } as React.CSSProperties}
          >
            {t('accroche')}
          </p>

          <div
            className="anim-apparition mt-7 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:flex-wrap"
            style={{ '--rang': 10 } as React.CSSProperties}
          >
            <Link
              href={LIEN_CUISINE}
              className="brillance touch-48 inline-flex items-center justify-center gap-2 rounded-pill bg-soleil px-6 font-display text-base font-extrabold text-nuit shadow-[0_12px_30px_-10px_rgb(255_197_61/0.7)] transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:hover:-translate-y-0.5"
            >
              <CookingPot aria-hidden className="size-6" strokeWidth={2.2} />
              {t('actionCuisine')}
            </Link>

            <Link
              href={LIEN_MARCHE}
              className="touch-48 inline-flex items-center justify-center gap-2 rounded-pill bg-white/10 px-6 font-display text-base font-extrabold text-white ring-2 ring-white/60 backdrop-blur transition-colors duration-(--dur-micro) hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <ShoppingBasket aria-hidden className="size-6" strokeWidth={2.2} />
              {t('actionMarche')}
            </Link>
          </div>

          <ul
            className="anim-apparition mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold opacity-95"
            style={{ '--rang': 12 } as React.CSSProperties}
          >
            <li className="inline-flex items-center gap-1.5">
              <Smartphone aria-hidden className="size-4 text-soleil" />
              {t('hero.preuvePaiement')}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden className="size-4 text-soleil" />
              {t('hero.preuveLivraison')}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Store aria-hidden className="size-4 text-soleil" />
              {t('hero.preuveLocal')}
            </li>
          </ul>
        </div>

        {/* Composition : décorative, à part la photo qui a son texte. */}
        <div className="mx-auto w-full max-w-[300px] min-[420px]:max-w-[360px] md:max-w-[460px]">
          <div className="orbite">
            <span aria-hidden="true" className="orbite-anneau" />
            <span aria-hidden="true" className="orbite-anneau orbite-anneau-2" />

            <div className="orbite-photo">
              {/* Image locale déjà optimisée (webp, 180 Ko) : next/image n'apporterait rien ici. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/marche.webp"
                alt={t('hero.visuelAlt')}
                width={1180}
                height={787}
                fetchPriority="high"
                decoding="async"
              />
            </div>

            {BULLES.map((bulle, rang) => (
              <span
                key={bulle.src}
                aria-hidden="true"
                className="bulle"
                style={{ ...bulle.style, '--rang': rang } as unknown as React.CSSProperties}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={bulle.src} alt="" width={160} height={160} loading="lazy" decoding="async" />
              </span>
            ))}

            <span
              aria-hidden="true"
              className="pastille-flottante -bottom-3 left-1/2 -translate-x-1/2 sm:bottom-auto sm:top-[22%] sm:-left-[12%] sm:translate-x-0"
              style={{ '--rang': 7, '--duree': '8s', '--amplitude': '8px' } as React.CSSProperties}
            >
              <BadgeCheck className="size-5 shrink-0 text-primary" />
              {t('hero.pastilleCuisine')}
            </span>
            <span
              aria-hidden="true"
              className="pastille-flottante hidden sm:inline-flex sm:right-[-8%] sm:bottom-[18%]"
              style={{ '--rang': 8, '--duree': '9s', '--amplitude': '10px' } as React.CSSProperties}
            >
              <ShieldCheck className="size-5 shrink-0 text-primary" />
              {t('hero.pastillePaiement')}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
