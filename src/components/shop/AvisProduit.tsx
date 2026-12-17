import { Star } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { FormulaireAvis } from '@/components/shop/FormulaireAvis';
import { depotAutorise, type EtatDepotAvis } from '@/features/catalog/avis';
import type { MonAvis } from '@/features/catalog/avis-lecture';
import type { FicheProduit } from '@/features/catalog/fiche';

/** Avis publiés, présentés sans exposer l'identité ou les coordonnées des clients. */
export async function AvisProduit({
  produitId,
  noteMoyenne,
  nombreAvis,
  avis,
  etatDepot,
  monAvis,
}: {
  produitId: string;
  noteMoyenne: number;
  nombreAvis: number;
  avis: FicheProduit['reviews'];
  etatDepot: EtatDepotAvis;
  monAvis: MonAvis;
}) {
  const [t, locale] = await Promise.all([getTranslations('produit'), getLocale()]);
  const noteFormatee = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
    noteMoyenne,
  );
  const formatDate = new Intl.DateTimeFormat(`${locale}-SN`, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Africa/Dakar',
  });

  return (
    <section aria-labelledby="avis-produit-titre" className="mt-12 border-t border-border pt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="avis-produit-titre" className="font-display text-2xl font-extrabold">
          {t('avis')}
        </h2>
        {nombreAvis > 0 ? (
          <div
            role="img"
            className="flex items-center gap-2"
            aria-label={t('noteAccessible', { note: noteFormatee, nombre: nombreAvis })}
          >
            <span aria-hidden className="flex text-piment">
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  className="size-5"
                  fill={index < Math.round(noteMoyenne) ? 'currentColor' : 'none'}
                />
              ))}
            </span>
            <span aria-hidden className="font-bold tabular-nums">
              {noteFormatee}
            </span>
            <span aria-hidden className="text-sm text-muted-foreground">
              {t('nombreAvis', { nombre: nombreAvis })}
            </span>
          </div>
        ) : null}
      </div>

      {avis.length > 0 ? (
        <ul className="mt-5 divide-y divide-border">
          {avis.map((item) => (
            <li key={item.id} className="py-4 first:pt-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="sr-only">{t('noteSurCinq', { note: item.rating })}</span>
                <span aria-hidden className="flex text-piment">
                  {Array.from({ length: 5 }, (_, index) => (
                    <Star
                      key={index}
                      className="size-4"
                      fill={index < item.rating ? 'currentColor' : 'none'}
                    />
                  ))}
                </span>
                <time
                  dateTime={item.createdAt.toISOString()}
                  className="text-sm text-muted-foreground"
                >
                  {formatDate.format(item.createdAt)}
                </time>
              </div>
              {item.comment ? <p className="mt-2 whitespace-pre-line">{item.comment}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-muted-foreground">{t('aucunAvis')}</p>
      )}

      {depotAutorise(etatDepot) ? (
        <FormulaireAvis
          produitId={produitId}
          noteInitiale={monAvis?.rating ?? null}
          commentaireInitial={monAvis?.comment ?? null}
          modification={etatDepot === 'modifiable'}
        />
      ) : null}
      {etatDepot === 'non-achete' ? (
        <p className="mt-6 rounded-card bg-soft p-4 text-sm text-muted-foreground">
          {t('avisReserve')}
        </p>
      ) : null}
    </section>
  );
}
