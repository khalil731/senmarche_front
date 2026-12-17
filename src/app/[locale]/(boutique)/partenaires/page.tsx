import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { VignettePartenaire } from '@/components/partners/VignettePartenaire';
import {
  PARTENAIRES_PAR_PAGE,
  PAGES_PARTENAIRES_MAX,
  compterPartenairesPublics,
  listerPartenairesPublics,
} from '@/features/partners/public';

/** L'annuaire suit les validations de dossiers : jamais figé au build. */
export const instant = false;

export default async function PageAnnuairePartenaires({
  searchParams,
}: PageProps<'/[locale]/partenaires'>) {
  const [{ page }, t] = await Promise.all([searchParams, getTranslations('partenaires')]);
  const demandee = Number(Array.isArray(page) ? page[0] : page);
  const courante = Number.isInteger(demandee)
    ? Math.min(Math.max(1, demandee), PAGES_PARTENAIRES_MAX)
    : 1;

  const [partenaires, total] = await Promise.all([
    listerPartenairesPublics(PARTENAIRES_PAR_PAGE, courante),
    compterPartenairesPublics(),
  ]);
  const pages = Math.min(
    Math.max(1, Math.ceil(total / PARTENAIRES_PAR_PAGE)),
    PAGES_PARTENAIRES_MAX,
  );

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-10">
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{t('annuaireTitre')}</h1>
        <p className="mt-2 max-w-prose text-muted-foreground">{t('annuaireIntro')}</p>
        {total > 0 ? (
          <p className="mt-1 text-sm text-muted-foreground">{t('compteur', { nombre: total })}</p>
        ) : null}
      </header>

      {partenaires.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-soft p-5 text-muted-foreground">
          {t('aucun')}
        </p>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {partenaires.map((partenaire) => (
            <li key={partenaire.id}>
              <VignettePartenaire partenaire={partenaire} />
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav aria-label={t('pagination')} className="mt-8 flex items-center justify-between gap-3">
          {courante > 1 ? (
            <Link
              href={{ pathname: '/partenaires', query: { page: courante - 1 } }}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-5 font-semibold hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t('pagePrecedente')}
            </Link>
          ) : (
            <span />
          )}
          <p aria-live="polite" className="text-sm text-muted-foreground">
            {t('pageCourante', { page: courante, total: pages })}
          </p>
          {courante < pages ? (
            <Link
              href={{ pathname: '/partenaires', query: { page: courante + 1 } }}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-5 font-semibold hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t('pageSuivante')}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}

      <p className="mt-8 rounded-card bg-soft p-5 leading-relaxed text-muted-foreground">
        {t('annuaireExplication')}
      </p>
    </div>
  );
}
