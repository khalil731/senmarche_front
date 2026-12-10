import { Link } from '@/i18n/navigation';
import { notFound } from 'next/navigation';

import { ArrowLeft, Clock } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { FicheCuisine } from '@/components/cuisine/FicheCuisine';
import { IllustrationCatalogue } from '@/components/shop/IllustrationCatalogue';
import { chargerPlat } from '@/features/cuisine/donnees';

export const instant = false;

export default async function PagePlat({ params }: PageProps<'/[locale]/je-cuisine/[slug]'>) {
  const [{ slug }, t] = await Promise.all([params, getTranslations('plat')]);
  const donnees = await chargerPlat(slug);
  if (donnees.etat === 'introuvable') notFound();

  if (donnees.etat === 'indisponible') {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p role="status" className="rounded-card border border-border bg-soft p-6">
          {t('indisponiblePage')}
        </p>
      </div>
    );
  }

  const { plat, substituts } = donnees;
  return (
    <article className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10">
      <Link
        href="/je-cuisine"
        className="inline-flex min-h-12 items-center gap-2 rounded-pill px-3 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        <ArrowLeft aria-hidden className="size-5" />
        {t('retourListe')}
      </Link>
      <header className="mt-5 grid items-center gap-6 sm:grid-cols-[minmax(12rem,0.7fr)_1fr] sm:gap-10">
        <IllustrationCatalogue nom={plat.name} cle={`plat-${plat.slug}`} className="w-full" />
        <div>
          <p className="text-sm font-bold tracking-wide text-primary">{t('surtitre')}</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{plat.name}</h1>
          {plat.nameWo ? (
            <p lang="wo" className="mt-2 text-lg text-muted-foreground">
              {plat.nameWo}
            </p>
          ) : null}
          {plat.description ? (
            <p className="mt-4 max-w-2xl text-muted-foreground">{plat.description}</p>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            <span className="inline-flex items-center gap-2 rounded-pill bg-soft px-3 py-2 font-semibold">
              <Clock aria-hidden className="size-4" />
              {t('minutes', { minutes: plat.prepMinutes })}
            </span>
            <span className="rounded-pill bg-soft px-3 py-2 font-semibold">
              {plat.budgetLevel === 'economique' ? t('budgetEconomique') : t('budgetMoyen')}
            </span>
          </div>
        </div>
      </header>
      <FicheCuisine plat={plat} substituts={substituts} />
    </article>
  );
}
