import {Store as PageIcon} from 'lucide-react';
import Image from 'next/image';

import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { chargerPartenairePublic } from '@/features/partners/public';

export const instant = false;

export default async function PagePartenaire({
  params,
}: PageProps<'/[locale]/partenaire/[slug]'>) {
  const { slug } = await params;
  const partenaire = await chargerPartenairePublic(slug);
  if (!partenaire) notFound();

  const [t, tPartenaires] = await Promise.all([
    getTranslations('partenaires'),
    getTranslations('partenaires.types'),
  ]);

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-10">
      <header className="rounded-card border border-border bg-background p-5 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          {partenaire.photo ? (
            <Image
              src={partenaire.photo}
              alt={t('photoAlt', { nom: partenaire.name })}
              width={144}
              height={144}
              unoptimized
              className="size-28 rounded-card object-cover sm:size-36"
            />
          ) : (
            <div
              aria-hidden
              className="flex size-28 shrink-0 items-center justify-center rounded-card bg-soft font-display text-3xl font-extrabold text-primary sm:size-36"
            >
              {partenaire.name.slice(0, 1).toLocaleUpperCase()}
            </div>
          )}
          <div>
            <p className="text-sm font-bold text-primary">
              {tPartenaires(partenaire.type)}
              {partenaire.market ? ` · ${partenaire.market}` : ''}
            </p>
            <h1 className="mt-1 font-display text-3xl font-extrabold sm:text-4xl"><PageIcon className="pageIcon" aria-hidden/>
              {partenaire.name}
            </h1>
            {partenaire.story ? (
              <p className="mt-3 max-w-prose leading-relaxed text-muted-foreground">
                {partenaire.story}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      <p className="mt-6 rounded-card bg-soft p-5 leading-relaxed text-muted-foreground">{t('annuaireExplication')}</p>
    </div>
  );
}
