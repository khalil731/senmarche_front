'use client';

import { Link } from '@/i18n/navigation';
import { usePathname } from '@/i18n/navigation';

import { useTranslations } from 'next-intl';

import { IconeNavigation } from '@/components/layout/IconeNavigation';
import { estLienActif, navigationPrincipale } from '@/features/navigation/liens';

/** Les entrées de section de l'en-tête (le compte vit à droite, avec le panier). */
const LIENS_SECTION = navigationPrincipale.filter(
  (lien) => lien.icone !== 'accueil' && lien.icone !== 'compte',
);

/**
 * Sections en toutes lettres dans l'en-tête, à partir de la tablette.
 * Sur téléphone, ces mêmes destinations sont dans la barre basse.
 *
 * `chemin` à `null` = chemin pas encore connu : les liens s'affichent sans
 * marque « page courante » (voir `LiensUnivers`).
 */
export function LiensSections({ chemin }: { chemin: string | null }) {
  const t = useTranslations('navigation');

  return (
    <nav aria-label={t('titreSections')} className="hidden shrink-0 md:block">
      <ul className="flex items-center gap-1">
        {LIENS_SECTION.map((lien) => {
          const actif = chemin !== null && estLienActif(lien.href, chemin);

          return (
            <li key={lien.href}>
              <Link
                href={lien.href}
                aria-current={actif ? 'page' : undefined}
                data-actif={actif || undefined}
                className="touch-48 flex items-center gap-2 rounded-pill px-3 text-sm font-semibold text-foreground transition-colors duration-(--dur-micro) hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary data-actif:bg-soft data-actif:text-primary"
              >
                <IconeNavigation nom={lien.icone} className="size-5" />
                {t(lien.cle)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Les mêmes liens, qui marquent la section correspondant au chemin courant. */
export function LiensSectionsSelonRoute() {
  return <LiensSections chemin={usePathname()} />;
}
