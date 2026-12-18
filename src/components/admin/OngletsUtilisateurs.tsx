import { ShieldCheck, UsersRound } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';

/**
 * Sous-onglets de la section Utilisateurs : les comptes d'un côté, les
 * profils d'accès (droits des agents) de l'autre. Deux vraies pages, pour
 * qu'un lien ou un retour arrière retombe sur le bon onglet.
 *
 * L'onglet Profils n'est montré qu'à qui peut les gérer : sa page refait le
 * contrôle de son côté.
 */
export async function OngletsUtilisateurs({
  actif,
  profils,
}: {
  actif: 'comptes' | 'profils';
  profils: boolean;
}) {
  const t = await getTranslations('admin.utilisateurs.onglets');
  const onglets = [
    { cle: 'comptes', href: '/admin/utilisateurs', Icone: UsersRound },
    ...(profils
      ? [{ cle: 'profils', href: '/admin/utilisateurs/profils', Icone: ShieldCheck }]
      : []),
  ] as const;
  if (onglets.length < 2) return null;

  return (
    <nav
      aria-label={t('titre')}
      className="defile mt-5 flex gap-2 overflow-x-auto border-b border-border pb-px"
    >
      {onglets.map(({ cle, href, Icone }) => {
        const courant = cle === actif;
        return (
          <Link
            key={cle}
            href={href}
            aria-current={courant ? 'page' : undefined}
            className={`touch-48 -mb-px inline-flex shrink-0 items-center gap-2 border-b-[3px] px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${courant ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
          >
            <Icone aria-hidden className="size-5 shrink-0" />
            {t(cle)}
          </Link>
        );
      })}
    </nav>
  );
}
