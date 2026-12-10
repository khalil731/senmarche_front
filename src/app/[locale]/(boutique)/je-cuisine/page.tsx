import { Link } from '@/i18n/navigation';

import { Clock } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { IllustrationCatalogue } from '@/components/shop/IllustrationCatalogue';
import { platsDisponibles } from '@/features/cuisine/donnees';

/** La liste dépend du catalogue et attend la base au moment de la requête. */
export const instant = false;

export default async function PageJeCuisine() {
  const [t, plats] = await Promise.all([getTranslations('plat'), platsDisponibles()]);

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-10">
      <header className="max-w-2xl">
        <p className="text-sm font-bold tracking-wide text-primary">{t('surtitre')}</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{t('titreListe')}</h1>
        <p className="mt-3 text-muted-foreground">{t('introListe')}</p>
      </header>

      {plats.length ? (
        <ul className="mt-8 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {plats.map((plat, index) => (
            <li key={plat.id}>
              <Link
                href={`/je-cuisine/${plat.slug}`}
                className="group flex h-full min-h-80 flex-col rounded-card border border-border bg-background p-4 transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:hover:-translate-y-1"
              >
                <IllustrationCatalogue nom={plat.name} cle={`plats-${index}`} className="w-full" />
                <h2 className="mt-4 font-display text-xl leading-tight font-bold">{plat.name}</h2>
                {plat.nameWo ? (
                  <p lang="wo" className="mt-1 text-sm text-muted-foreground">
                    {plat.nameWo}
                  </p>
                ) : null}
                {plat.description ? (
                  <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
                    {plat.description}
                  </p>
                ) : null}
                <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Clock aria-hidden className="size-4" />
                    {t('minutes', { minutes: plat.prepMinutes })}
                  </span>
                  <span className="rounded-pill bg-soft px-3 py-1 font-semibold text-primary">
                    {plat.budgetLevel === 'economique' ? t('budgetEconomique') : t('budgetMoyen')}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8 rounded-card border border-border bg-soft p-6 text-muted-foreground">
          {t('listeVide')}
        </p>
      )}
    </div>
  );
}
