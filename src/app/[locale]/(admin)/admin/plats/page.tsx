import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { rolesSection } from '@/features/admin/navigation';
import { listerPlatsAdmin } from '@/features/admin/plats';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PagePlatsAdmin({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/plats'>) {
  const [{ locale }, filtres] = await Promise.all([params, searchParams]);
  await requireRole(rolesSection('plats'), locale);

  const recherche = typeof filtres.q === 'string' ? filtres.q : undefined;
  const [t, plats] = await Promise.all([
    getTranslations('admin.plat'),
    listerPlatsAdmin(recherche),
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{t('titreListe')}</h1>
        <Link
          href="/admin/plats/nouveau"
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('nouveau')}
        </Link>
      </div>

      <form action="" className="mt-5 flex flex-wrap gap-2">
        <label htmlFor="recherche-plat" className="sr-only">
          {t('rechercheLabel')}
        </label>
        <input
          id="recherche-plat"
          name="q"
          defaultValue={recherche ?? ''}
          placeholder={t('recherchePlaceholder')}
          className="touch-48 min-w-56 flex-1 rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <button
          type="submit"
          className="touch-48 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('filtrer')}
        </button>
      </form>

      {plats.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucun')}
        </p>
      ) : (
        <ul className="mt-5 space-y-2">
          {plats.map((plat) => (
            <li key={plat.id}>
              <Link
                href={`/admin/plats/${plat.id}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-background p-4 hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span>
                  <span className="block font-display font-bold">{plat.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {t('minutesCourt', { nombre: plat.prepMinutes })} ·{' '}
                    {t(`budgets.${plat.budgetLevel}`)} ·{' '}
                    {t('ingredientsCourt', { nombre: plat._count.ingredients })}
                    {plat.isActive ? '' : ` · ${t('inactif')}`}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
