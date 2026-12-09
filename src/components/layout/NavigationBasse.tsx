'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { IconeNavigation } from '@/components/layout/IconeNavigation';
import { estLienActif, navigationPrincipale } from '@/features/navigation/liens';

/**
 * Barre de navigation basse, visible sur téléphone uniquement.
 *
 * Cinq destinations fixes (design system § 6) : c'est le repère principal pour
 * un utilisateur qui lit peu. Chaque cible fait au moins 48 px de haut et
 * affiche pictogramme **et** mot.
 *
 * Client component parce qu'elle a besoin du chemin courant pour marquer
 * l'entrée active (`aria-current`), ce qu'un Server Component ne voit pas.
 */
export function NavigationBasse() {
  const chemin = usePathname();
  const t = useTranslations('navigation');

  return (
    <nav
      aria-label={t('titreBarreBasse')}
      /* `pb-safe` : on laisse passer la zone de geste des iPhone et des Android
         récents, sinon le dernier onglet est sous la barre système. */
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch">
        {navigationPrincipale.map((lien) => {
          const actif = estLienActif(lien.href, chemin);

          return (
            <li key={lien.href} className="flex-1">
              <Link
                href={lien.href}
                aria-current={actif ? 'page' : undefined}
                data-actif={actif || undefined}
                className="touch-48 flex h-full flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-semibold text-muted-foreground transition-colors duration-(--dur-micro) data-actif:text-primary"
              >
                <IconeNavigation nom={lien.icone} className="size-6" />
                <span className="text-center leading-tight">{t(lien.cle)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
