import { Photo } from '@/components/media/Photo';
import { Info } from '@/components/admin/Info';
import { CookingPot as PageIcon } from 'lucide-react';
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
  const acteur = await requireRole(rolesSection('plats'), locale, 'plats');

  const recherche = typeof filtres.q === 'string' ? filtres.q : undefined;
  const [t, plats] = await Promise.all([
    getTranslations('admin.plat'),
    listerPlatsAdmin(recherche),
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <header className="adminIntro pageIntro">
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
            <PageIcon className="pageIcon" aria-hidden />
            {t('titreListe')}
          </h1>
        </header>
        {!acteur.permissions || acteur.permissions.includes('creerPlat') ? (
          <Link
            href="/admin/plats/nouveau"
            className="touch-48 inline-flex items-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('nouveau')}
          </Link>
        ) : null}
      </div>
      <Info texte="Les quantités sont indiquées pour une personne. Un produit ne peut être ajouté qu’une fois. Les substituts sont les références de remplacement séparées par des virgules." />

      <form action="" className="mt-5 flex flex-wrap gap-2">
        <label htmlFor="recherche-plat" className="sr-only">
          {t('rechercheLabel')}
        </label>
        <input
          id="recherche-plat"
          name="q"
          defaultValue={recherche ?? ''}
          placeholder={t('recherchePlaceholder')}
          className="touch-48 flex-[1_1_100%] rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-[1_1_14rem]"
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
        <ul className="catalogueEquipe">
          {plats.map((plat) => (
            <li key={plat.id}>
              <Photo url={plat.image ?? ''} alt={plat.name} />
              {!acteur.permissions || acteur.permissions.includes('modifierPlat') ? (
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
              ) : (
                <Link className="font-semibold underline" href={`/admin/plats/${plat.id}`}>
                  {plat.name}
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
