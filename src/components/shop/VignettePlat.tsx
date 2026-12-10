import { Link } from '@/i18n/navigation';

import { Clock } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { IllustrationCatalogue } from '@/components/shop/IllustrationCatalogue';
import type { PlatVignette } from '@/features/catalog/accueil';

/** `Dish.budgetLevel` est une chaîne en base ; seules ces deux valeurs sont attendues. */
const CLES_BUDGET: Record<string, string> = {
  economique: 'budgetEconomique',
  moyen: 'budgetMoyen',
};

/**
 * Carte d'un plat « Je cuisine… », pour le carrousel de l'accueil.
 *
 * La page plat (sélecteur de personnes, budget, ingrédients cochables) est la
 * tâche 1.6 ; la carte se contente d'amener jusqu'à elle.
 */
export async function VignettePlat({
  plat,
  cle,
}: {
  plat: PlatVignette;
  /** Identifiant unique dans la page, pour l'`id` du motif SVG. */
  cle: string;
}) {
  const t = await getTranslations('plat');
  const cleBudget = CLES_BUDGET[plat.budgetLevel];

  return (
    <Link
      href={`/je-cuisine/${plat.slug}`}
      className="group flex h-full flex-col rounded-card border border-border bg-background p-3 transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:hover:-translate-y-1"
    >
      <IllustrationCatalogue nom={plat.name} cle={cle} />

      <h3 className="mt-3 font-display text-base leading-tight font-bold">{plat.name}</h3>
      {plat.nameWo ? (
        <p lang="wo" className="text-sm text-muted-foreground">
          {plat.nameWo}
        </p>
      ) : null}

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Clock aria-hidden className="size-4" />
          {t('minutes', { minutes: plat.prepMinutes })}
        </span>
        {cleBudget ? (
          <span className="rounded-pill bg-soft px-2 py-0.5 font-semibold text-primary">
            {t(cleBudget)}
          </span>
        ) : null}
      </div>
    </Link>
  );
}
