import { Link } from '@/i18n/navigation';

import { notFound } from 'next/navigation';

import { RotateCw, Star } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { AvisProduit } from '@/components/shop/AvisProduit';
import { CommandeProduit } from '@/components/shop/CommandeProduit';
import { GalerieProduit } from '@/components/shop/GalerieProduit';
import { SpeakButton } from '@/components/a11y/SpeakButton';
import { VignetteProduit } from '@/components/shop/VignetteProduit';
import { badgesProduit, prixVignette } from '@/features/catalog/badges';
import { chargerEtatAvisProduit } from '@/features/catalog/avis-lecture';
import { chargerFicheProduit } from '@/features/catalog/fiche';
import { formatFcfa } from '@/lib/money';

/** Cette route dépend du catalogue à jour et ne peut pas être figée au build. */
export const instant = false;

export default async function PageProduit({ params }: PageProps<'/[locale]/produit/[slug]'>) {
  const { slug } = await params;
  const donnees = await chargerFicheProduit(slug);

  if (donnees.etat === 'introuvable') notFound();

  const [t, locale] = await Promise.all([getTranslations('produit'), getLocale()]);

  if (donnees.etat === 'indisponible') {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="font-display text-2xl font-extrabold">{t('indisponible')}</h1>
        <a
          href={`/${locale}/produit/${encodeURIComponent(slug)}`}
          className="touch-48 mt-5 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <RotateCw aria-hidden className="size-5" />
          {t('reessayer')}
        </a>
      </div>
    );
  }

  const { produit, prixFlash, similaires } = donnees;
  // Droit d'écrire un avis : lu après la fiche, car il dépend de la session et
  // de l'historique de commandes, pas du catalogue.
  const etatAvis = await chargerEtatAvisProduit(produit.id);
  const univers = produit.universe === 'BEAUTE' ? 'beaute' : 'marche';
  const prix = prixVignette({
    ...produit,
    prixFlash: prixFlash !== null && prixFlash < produit.price ? prixFlash : undefined,
  });
  const badges = badgesProduit(produit, prix);

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-5 sm:px-6 sm:py-8">
      <nav aria-label={t('filAriane')} className="mb-5 text-sm text-muted-foreground">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <li>
            <Link
              href={`/${univers}`}
              className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {t(univers)}
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li>
            <Link
              href={`/${univers}/${produit.category.slug}`}
              className="rounded-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
            >
              {produit.category.name}
            </Link>
          </li>
          <li aria-hidden>›</li>
          <li aria-current="page" className="font-semibold text-foreground">
            {produit.name}
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 md:grid-cols-2 md:gap-10 lg:gap-14">
        <GalerieProduit nom={produit.name} images={produit.images} />

        <div className="min-w-0">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-3xl leading-tight font-extrabold sm:text-4xl">
                {produit.name}
              </h1>
            </div>
            <SpeakButton texte={produit.name} audioUrl={produit.audioWo} className="size-12" />
          </div>

          <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-3xl font-extrabold tabular-nums">
              {formatFcfa(prix.prixAffiche)}
            </span>
            {prix.prixBarre ? (
              <span className="text-base text-muted-foreground line-through">
                {formatFcfa(prix.prixBarre)}
              </span>
            ) : null}
            <span className="text-sm text-muted-foreground">
              {t('unite', { unite: produit.saleUnit })}
            </span>
          </p>

          {badges.length > 0 ? (
            <ul className="mt-3 flex flex-wrap gap-2">
              {badges.map((badge) => (
                <li
                  key={badge}
                  className="rounded-pill bg-soft px-3 py-1 text-sm font-semibold text-primary"
                >
                  {t(badge)}
                </li>
              ))}
            </ul>
          ) : null}

          <div className="mt-4 flex items-center gap-2">
            <span aria-hidden className="flex text-piment">
              {Array.from({ length: 5 }, (_, index) => (
                <Star
                  key={index}
                  aria-hidden
                  className="size-5"
                  fill={index < Math.round(produit.ratingAvg) ? 'currentColor' : 'none'}
                />
              ))}
            </span>
            <span className="text-sm font-semibold">
              {produit.ratingCount > 0
                ? t('resumeAvis', {
                    note: new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
                      produit.ratingAvg,
                    ),
                    nombre: produit.ratingCount,
                  })
                : t('aucuneNote')}
            </span>
          </div>

          {produit.description ? (
            <p className="mt-5 max-w-prose leading-relaxed whitespace-pre-line text-muted-foreground">
              {produit.description}
            </p>
          ) : null}

          <CommandeProduit
            produitId={produit.id}
            slug={produit.slug}
            nom={produit.name}
            unite={produit.saleUnit}
            prixUnitaire={prix.prixAffiche}
          />
        </div>
      </div>

      <AvisProduit
        produitId={produit.id}
        noteMoyenne={produit.ratingAvg}
        nombreAvis={produit.ratingCount}
        avis={produit.reviews}
        etatDepot={etatAvis.etat}
        monAvis={etatAvis.monAvis}
      />

      {similaires.length > 0 ? (
        <section
          aria-labelledby="produits-similaires-titre"
          className="mt-12 border-t border-border pt-8"
        >
          <h2 id="produits-similaires-titre" className="font-display text-2xl font-extrabold">
            {t('similaires')}
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {similaires.map((similaire, index) => (
              <VignetteProduit
                key={similaire.id}
                produit={similaire}
                cle={`similaires-${similaire.id}-${index}`}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
