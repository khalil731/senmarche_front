'use client';

import { useState } from 'react';

import Image from 'next/image';
import { useTranslations } from 'next-intl';

import { IllustrationCatalogue } from '@/components/shop/IllustrationCatalogue';

/** Galerie tactile et clavier de la fiche produit. */
export function GalerieProduit({ nom, images }: { nom: string; images: string[] }) {
  const t = useTranslations('produit');
  const galerie = images.length > 0 ? images : [''];
  const [selection, setSelection] = useState(0);
  const [imagesEnErreur, setImagesEnErreur] = useState<number[]>([]);
  const image = galerie[selection] ?? '';
  const imageValide = image.length > 0 && !imagesEnErreur.includes(selection);
  const source = sourceImage(image);

  return (
    <div className="min-w-0">
      <div className="relative">
        {imageValide ? (
          <div className="relative aspect-square overflow-hidden rounded-card bg-soft">
            <Image
              src={source}
              alt={nom}
              fill
              unoptimized
              sizes="(max-width: 767px) 100vw, 50vw"
              className="object-cover"
              onError={() => setImagesEnErreur((actuelles) => [...actuelles, selection])}
            />
          </div>
        ) : (
          <IllustrationCatalogue nom={nom} cle={`fiche-produit-${selection}`} />
        )}
        {galerie.length > 1 ? (
          <span className="absolute right-3 bottom-3 rounded-pill bg-background/90 px-3 py-1 text-sm font-semibold text-foreground">
            {t('imageCompteur', { courante: selection + 1, total: galerie.length })}
          </span>
        ) : null}
      </div>

      {galerie.length > 1 ? (
        <div
          role="group"
          aria-label={t('galerie')}
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
        >
          {galerie.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              aria-label={t('imageNumero', { nombre: index + 1 })}
              aria-pressed={selection === index}
              onClick={() => setSelection(index)}
              className="touch-48 relative size-12 shrink-0 overflow-hidden rounded-lg border-2 border-border bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:border-primary"
            >
              {src && !imagesEnErreur.includes(index) ? (
                <Image
                  src={sourceImage(src)}
                  alt=""
                  fill
                  unoptimized
                  sizes="48px"
                  className="object-cover"
                  onError={() => setImagesEnErreur((actuelles) => [...actuelles, index])}
                />
              ) : (
                <span aria-hidden className="font-display text-lg font-bold text-primary/60">
                  {[...nom.trim()][0]?.toLocaleUpperCase('fr-SN') ?? '?'}
                </span>
              )}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function sourceImage(image: string): string {
  if (image.startsWith('https://')) return image;
  return image.startsWith('/') ? image : `/${image}`;
}
