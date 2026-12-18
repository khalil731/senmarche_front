import {
  Box,
  ClipboardList,
  CircleAlert,
  CookingPot,
  Gauge,
  Star,
  Tag,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { LienSectionAdmin } from '@/components/admin/LienSectionAdmin';
import { getPathname } from '@/i18n/navigation';
import { SECTIONS_ADMIN, sectionsVisibles } from '@/features/admin/navigation';

/** Chaque `icone` de la table de navigation a son icône Lucide ici, et nulle part ailleurs. */
const ICONES: Record<string, LucideIcon> = {
  jauge: Gauge,
  panier: ClipboardList,
  boite: Box,
  marmite: CookingPot,
  alerte: CircleAlert,
  etiquette: Tag,
  etoile: Star,
  personnes: Users,
  historique: ClipboardList,
};

/**
 * Navigation du dashboard, filtrée par rôle (tâche 3.1).
 *
 * Rendu côté serveur à partir des rôles relus en base par le layout : la liste
 * n'est pas « cachée en CSS », elle n'est pas envoyée du tout. Sur téléphone
 * elle devient une barre qui défile horizontalement — un gestionnaire travaille
 * aussi depuis son téléphone.
 */
export async function NavigationAdmin({
  roles,
  profil,
}: {
  profil?: import('@/features/admin/profils').Profil | null;
  roles: readonly string[];
}) {
  const t = await getTranslations('admin');
  const locale = await getLocale();
  const sections = (profil ? SECTIONS_ADMIN : sectionsVisibles(roles)).filter(
    (s) => !profil || profil.actions.some((a) => a === s.cle),
  );

  return (
    <nav
      aria-label={t('navigationTitre')}
      className="border-b border-border bg-background md:w-64 md:shrink-0 md:border-r md:border-b-0"
    >
      <p className="px-4 pt-4 font-display text-lg font-extrabold sm:px-5">{t('titre')}</p>
      <ul className="flex gap-2 overflow-x-auto px-3 py-3 md:flex-col md:gap-1 md:overflow-visible md:px-3">
        {sections.map((section) => {
          const Icone = ICONES[section.icone] ?? Box;
          return (
            <li key={section.cle} className="shrink-0 md:shrink">
              <LienSectionAdmin
                href={getPathname({ locale, href: section.href })}
                cible={section.href}
                className="touch-48 flex items-center gap-3 rounded-pill px-4 font-semibold whitespace-nowrap hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Icone aria-hidden className="size-5 shrink-0 text-primary" />
                {t(`sections.${section.cle}`)}
              </LienSectionAdmin>
            </li>
          );
        })}
      </ul>
      {!roles.includes('SUPER_ADMIN') && (
        <p className="hidden px-5 pb-4 text-xs text-muted-foreground md:block">
          {t('rappelRoles')}
        </p>
      )}
    </nav>
  );
}
