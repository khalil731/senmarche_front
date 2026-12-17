import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { listerJournal } from '@/features/admin/journal';
import { rolesSection } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PageJournalAdmin({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/journal'>) {
  const [{ locale }, filtres] = await Promise.all([params, searchParams]);
  await requireRole(rolesSection('journal'), locale);

  const action = typeof filtres.action === 'string' ? filtres.action : undefined;
  const page = Number(Array.isArray(filtres.page) ? filtres.page[0] : filtres.page);

  const [t, resultat] = await Promise.all([
    getTranslations('admin.journal'),
    listerJournal({ action, page: Number.isInteger(page) ? page : 1 }),
  ]);

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{t('titre')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitre')}</p>

      <form action="" className="mt-5 flex flex-wrap gap-2">
        <label htmlFor="filtre-action" className="sr-only">
          {t('filtreAction')}
        </label>
        <select
          id="filtre-action"
          name="action"
          defaultValue={action ?? ''}
          className="touch-48 rounded-pill border border-border bg-background px-4"
        >
          <option value="">{t('toutesActions')}</option>
          {resultat.actions.map((valeur) => (
            <option key={valeur} value={valeur}>
              {valeur}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="touch-48 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('filtrer')}
        </button>
      </form>

      {resultat.lignes.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucune')}
        </p>
      ) : (
        <ol className="mt-5 space-y-2">
          {resultat.lignes.map((ligne) => (
            <li key={ligne.id} className="rounded-card border border-border bg-background p-4">
              <p className="text-sm">
                <strong>{ligne.action}</strong> · {ligne.entity}
                {ligne.entityId ? ` · ${ligne.entityId}` : ''}
              </p>
              <p className="text-xs text-muted-foreground">
                {ligne.createdAt.toISOString().slice(0, 16).replace('T', ' ')} ·{' '}
                {ligne.user.firstName ?? ligne.user.phone ?? '—'}
              </p>
              {ligne.diff ? (
                <pre className="mt-2 overflow-x-auto rounded-card bg-soft p-2 text-xs">
                  {JSON.stringify(ligne.diff)}
                </pre>
              ) : null}
            </li>
          ))}
        </ol>
      )}

      {resultat.pages > 1 ? (
        <nav aria-label={t('pagination')} className="mt-6 flex items-center gap-3">
          {resultat.page > 1 ? (
            <Link
              href={{
                pathname: '/admin/journal',
                query: { ...(action ? { action } : {}), page: resultat.page - 1 },
              }}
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
              href={{
                pathname: '/admin/journal',
                query: { ...(action ? { action } : {}), page: resultat.page + 1 },
              }}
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
