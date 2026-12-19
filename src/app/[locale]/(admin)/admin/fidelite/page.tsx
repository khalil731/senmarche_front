import { Info } from '@/components/admin/Info';
import { BadgePercent as PageIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { CadeauPoints } from '@/components/admin/CadeauPoints';
import { classementFidelite } from '@/features/admin/fidelite';
import { rolesSection } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';
import { Bareme } from '@/components/admin/Bareme';
import { regles } from '@/features/admin/regles';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function PageFideliteAdmin({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/fidelite'>) {
  const [{ locale }, filtres] = await Promise.all([params, searchParams]);
  const acteur = await requireRole(rolesSection('fidelite'), locale, 'fidelite');

  const configFidelite = await regles(prisma);
  const page = Number(Array.isArray(filtres.page) ? filtres.page[0] : filtres.page);
  const [t, resultat] = await Promise.all([
    getTranslations('admin.fidelite'),
    classementFidelite(Number.isInteger(page) ? page : 1),
  ]);

  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {t('titre')}
        </h1>
      </header>
      <Info texte="Les points sont crédités après livraison. Les bonus modifiés ne changent pas les points déjà acquis." />
      <p className="mt-1 text-sm text-muted-foreground">
        {t('compteur', { nombre: resultat.total })}
      </p>

      <p className="mt-4 rounded-card border border-border bg-background p-4 text-sm text-muted-foreground">
        {t('baremeActif', {
          fcfa: configFidelite.fcfaParPoint,
          points: configFidelite.conversion.points,
          reduction: configFidelite.conversion.reductionFcfa,
        })}
      </p>

      {(!acteur.permissions || acteur.permissions.includes('bareme')) && (
        <Bareme valeurs={configFidelite} />
      )}
      {resultat.comptes.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucun')}
        </p>
      ) : (
        <ul className="mt-5 space-y-2">
          {resultat.comptes.map((compte, rang) => (
            <li
              key={compte.id}
              className="grid gap-3 rounded-card border border-border bg-background p-4 sm:grid-cols-[2rem_1fr_auto_auto] sm:items-center"
            >
              <span className="font-display text-lg font-extrabold tabular-nums">
                {(resultat.page - 1) * 25 + rang + 1}
              </span>
              <span>
                <span className="block font-semibold">
                  {compte.user.firstName ?? compte.user.phone ?? compte.user.id}
                  {compte.user.isBlocked ? ` · ${t('bloque')}` : ''}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {t('commandes', { nombre: compte.user._count.orders })}
                </span>
              </span>
              <span className="text-sm tabular-nums">
                {t('niveaux.' + compte.tier)} · {t('solde', { points: compte.balance })} ·{' '}
                {t('douzeMois', { points: compte.points12m })}
              </span>
              {(!acteur.permissions || acteur.permissions.includes('cadeau')) && (
                <CadeauPoints userId={compte.user.id} />
              )}
            </li>
          ))}
        </ul>
      )}

      {resultat.pages > 1 ? (
        <nav aria-label={t('pagination')} className="mt-6 flex items-center gap-3">
          {resultat.page > 1 ? (
            <Link
              href={{ pathname: '/admin/fidelite', query: { page: resultat.page - 1 } }}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-4 font-semibold"
            >
              {t('precedente')}
            </Link>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {t('pageCourante', { page: resultat.page, total: resultat.pages })}
          </p>
          {resultat.page < resultat.pages ? (
            <Link
              href={{ pathname: '/admin/fidelite', query: { page: resultat.page + 1 } }}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-4 font-semibold"
            >
              {t('suivante')}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
