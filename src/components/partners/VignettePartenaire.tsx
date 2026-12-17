import Image from 'next/image';

import { Link } from '@/i18n/navigation';
import { getTranslations } from 'next-intl/server';

import type { PartenairePublic } from '@/features/partners/public';

/**
 * Carte d'un partenaire dans l'annuaire (tâche 1.10).
 *
 * Partagée par le bloc de l'accueil et la page `/partenaires` : deux copies de
 * la même carte, c'est la garantie qu'un champ ajouté un jour n'apparaîtra qu'à
 * un seul endroit. Elle ne montre que les champs de `PARTENAIRE_CHAMPS_PUBLICS`
 * — jamais un téléphone, jamais un taux de marge (règle n° 13).
 */
export async function VignettePartenaire({ partenaire }: { partenaire: PartenairePublic }) {
  const [t, types] = await Promise.all([
    getTranslations('partenaires'),
    getTranslations('partenaires.types'),
  ]);

  return (
    <Link
      href={`/partenaire/${partenaire.slug}`}
      className="flex h-full items-center gap-4 rounded-card border border-border bg-background p-4 transition-colors hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {partenaire.photo ? (
        <Image
          src={partenaire.photo}
          alt={t('photoAlt', { nom: partenaire.name })}
          width={64}
          height={64}
          unoptimized
          className="size-16 rounded-card object-cover"
        />
      ) : (
        <span
          aria-hidden
          className="flex size-16 shrink-0 items-center justify-center rounded-card bg-soft font-display text-2xl font-extrabold text-primary"
        >
          {partenaire.name.slice(0, 1).toLocaleUpperCase()}
        </span>
      )}
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-primary">
          {types(partenaire.type)}
          {partenaire.market ? ` · ${partenaire.market}` : ''}
        </span>
        <span className="mt-1 block font-display text-lg font-bold">{partenaire.name}</span>
        {partenaire.story ? (
          <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">
            {partenaire.story}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
