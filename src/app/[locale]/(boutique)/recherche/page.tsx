import { Link } from '@/i18n/navigation';

import { getTranslations } from 'next-intl/server';

import { VignettePlat } from '@/components/shop/VignettePlat';
import { VignetteProduit } from '@/components/shop/VignetteProduit';
import { libelleSynonyme, rechercher } from '@/features/search/recherche';

/** Les paramètres et résultats de recherche sont propres à chaque requête. */
export const instant = false;

export default async function PageRecherche({ searchParams }: PageProps<'/[locale]/recherche'>) {
  const [{ q }, t] = await Promise.all([searchParams, getTranslations('recherche')]);
  const requete = typeof q === 'string' ? q.trim().slice(0, 80) : '';
  const resultats = await rechercher(requete, 12);
  const synonyme = libelleSynonyme(requete);

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-10">
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">
          {requete ? t('titreResultats', { requete }) : t('titreVide')}
        </h1>
        {synonyme ? (
          <p className="mt-2 text-muted-foreground">{t('synonyme', { synonyme })}</p>
        ) : null}
      </header>

      {!requete ? (
        <p className="mt-6 rounded-card border border-border bg-soft p-5 text-muted-foreground">
          {t('aide')}
        </p>
      ) : resultats.etat === 'indisponible' ? (
        <p
          role="status"
          className="mt-6 rounded-card border border-border bg-soft p-5 text-muted-foreground"
        >
          {t('indisponible')}
        </p>
      ) : resultats.produits.length === 0 && resultats.plats.length === 0 ? (
        <div className="mt-6 rounded-card border border-border bg-soft p-5">
          <p className="text-muted-foreground">{t('aucunResultat')}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t('conseil')}</p>
        </div>
      ) : (
        <>
          {resultats.produits.length ? (
            <section aria-labelledby="resultats-produits" className="mt-8">
              <h2 id="resultats-produits" className="font-display text-2xl font-bold">
                {t('produitsTitre')}
              </h2>
              <ul className="mt-4 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {resultats.produits.map((produit, index) => (
                  <li key={produit.id}>
                    <VignetteProduit produit={produit} cle={`recherche-produit-${index}`} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {resultats.plats.length ? (
            <section aria-labelledby="resultats-plats" className="mt-10">
              <h2 id="resultats-plats" className="font-display text-2xl font-bold">
                {t('platsTitre')}
              </h2>
              <ul className="mt-4 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {resultats.plats.map((plat, index) => (
                  <li key={plat.id}>
                    <VignettePlat plat={plat} cle={`recherche-plat-${index}`} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}

      <Link
        href="/marche"
        className="touch-48 mt-8 inline-flex items-center rounded-pill bg-soft px-5 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        {t('retourCatalogue')}
      </Link>
    </div>
  );
}
