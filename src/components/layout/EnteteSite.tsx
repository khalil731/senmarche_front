import { Link } from '@/i18n/navigation';

import { ShoppingCart, User } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { ChampRecherche } from '@/components/layout/ChampRecherche';
import { CompteurPanier } from '@/components/layout/CompteurPanier';
import { LiensUnivers } from '@/components/layout/LiensUnivers';
import { LogoSenMarche } from '@/components/layout/LogoSenMarche';
import { SelecteurLangue } from '@/components/layout/SelecteurLangue';
import type { Locale } from '@/config/site';
import { liensEntete } from '@/features/navigation/liens';
import { ATTRIBUT_CIBLE_PANIER } from '@/features/panier/vol';

/**
 * En-tête global : logo, recherche, panier, compte.
 *
 * Collant en haut d'écran, car la recherche et le panier doivent rester à une
 * main de distance quand on fait défiler un long catalogue. Sur téléphone, les
 * destinations de section vivent dans la barre basse : l'en-tête ne garde que
 * la recherche et les deux actions de droite.
 */
export async function EnteteSite() {
  const [t, locale] = await Promise.all([getTranslations('navigation'), getLocale()]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1360px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:gap-x-4 sm:px-6">
        <Link
          href="/"
          className="touch-48 flex items-center gap-2 rounded-pill pr-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <LogoSenMarche className="size-9 shrink-0 sm:size-10" />
          <span className="hidden font-display text-lg leading-none font-extrabold text-primary sm:inline">
            {t('nomApp')}
          </span>
        </Link>

        {/* Les sections en toutes lettres à partir de la tablette ; sur
            téléphone c'est la barre basse qui les porte. */}
        <LiensUnivers />

        {/* Tablette et petit portable : la recherche passe sur sa propre ligne,
            sinon les sections, la langue et le panier l'écrasent. */}
        <ChampRecherche className="min-w-0 flex-1 md:order-last md:basis-full xl:order-none xl:basis-0" />

        <div className="flex shrink-0 items-center gap-1 md:ml-auto">
          <SelecteurLangue locale={locale as Locale} />
          <ActionEntete href={liensEntete.panier} libelle={t('panier')}>
            {/* `relative` : la pastille du compteur se place sur l'icône, et
                c'est cette boîte que l'animation de rebond fait bouger — pas
                le lien entier, dont le libellé sauterait avec. */}
            <span className="relative flex items-center" {...{ [ATTRIBUT_CIBLE_PANIER]: '' }}>
              <ShoppingCart aria-hidden className="size-6" strokeWidth={2.2} />
              <CompteurPanier />
            </span>
          </ActionEntete>

          <ActionEntete href={liensEntete.compte} libelle={t('compte')} masquerSurMobile>
            <User aria-hidden className="size-6" strokeWidth={2.2} />
          </ActionEntete>
        </div>
      </div>
    </header>
  );
}

/**
 * Action de l'en-tête : icône + libellé.
 *
 * Le libellé est visible dès qu'il y a la place et reste lisible par les
 * lecteurs d'écran le reste du temps — une icône nue n'est jamais une action
 * compréhensible (règle n° 7).
 */
function ActionEntete({
  href,
  libelle,
  masquerSurMobile,
  children,
}: {
  href: string;
  libelle: string;
  masquerSurMobile?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`touch-48 flex items-center justify-center gap-2 rounded-pill px-3 text-sm font-semibold text-foreground transition-colors duration-(--dur-micro) hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        masquerSurMobile ? 'hidden md:flex' : ''
      }`}
    >
      {children}
      <span className="sr-only lg:not-sr-only">{libelle}</span>
    </Link>
  );
}
