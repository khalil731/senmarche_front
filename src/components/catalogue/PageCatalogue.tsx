import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { PackageOpen, RotateCw, SearchX } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';

import { BarreFiltres } from '@/components/catalogue/BarreFiltres';
import { ChargerPlus } from '@/components/catalogue/ChargerPlus';
import { ChipsCategories } from '@/components/catalogue/ChipsCategories';
import { GrilleProduits } from '@/components/catalogue/GrilleProduits';
import { SqueletteGrille } from '@/components/catalogue/SqueletteGrille';
import { aMoinsUnFiltre, versUrl, type FiltresCatalogue } from '@/features/catalog/filtres';
import { categorieParSlug, categoriesDUnivers, listerProduits } from '@/features/catalog/liste';
import type { Univers } from '@/features/navigation/liens';

/**
 * Page d'un univers ou d'une catégorie (tâche 1.3).
 *
 * `/marche`, `/marche/fruits`, `/beaute` : une seule page, deux univers. Tout
 * ce qui change (couleurs, titre, catalogue) découle de `univers`, jamais
 * d'une couleur écrite ici — le thème vient de `data-universe`, posé par
 * `UniversSelonRoute` (règle n° 6).
 *
 * Server Component de bout en bout : seules la barre de filtres et la suite de
 * la grille embarquent du JS (règle n° 10). Le titre, les puces de catégories
 * et les filtres s'affichent dès que la catégorie est connue — deux requêtes
 * sur index ; seuls les produits attendent derrière leur suspension.
 */
export async function PageCatalogue({
  univers,
  slugCategorie,
  filtres,
}: {
  univers: Univers;
  slugCategorie?: string;
  filtres: FiltresCatalogue;
}) {
  const t = await getTranslations('catalogue');
  const racine = `/${univers}`;
  const chemin = slugCategorie ? `${racine}/${slugCategorie}` : racine;

  // Deux lectures indépendantes : l'arborescence des puces et la catégorie
  // ouverte. La seconde fait foi pour le titre et le filtrage — l'arborescence
  // masque les catégories vides, mais une catégorie vide atteinte par un lien
  // direct doit s'ouvrir sur une grille vide, pas sur une 404.
  const [categories, categorie] = await Promise.all([
    categoriesDUnivers(univers),
    slugCategorie ? categorieParSlug(slugCategorie, univers) : null,
  ]);

  if (slugCategorie && !categorie) notFound();

  const titre = categorie?.name ?? t(`${univers}Titre`);

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-10">
      <header>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">{titre}</h1>
        {categorie?.nameWo ? (
          <p lang="wo" className="mt-1 text-lg text-muted-foreground">
            {categorie.nameWo}
          </p>
        ) : (
          <p className="mt-2 max-w-prose text-muted-foreground">{t(`${univers}Description`)}</p>
        )}
      </header>

      <ChipsCategories
        categories={categories}
        chemin={racine}
        slugActif={slugCategorie}
        filtres={filtres}
      />

      <BarreFiltres filtres={filtres} chemin={chemin} />

      {/* La clé force un nouveau squelette à chaque changement de filtre ou de
          catégorie : sans elle, React garderait la grille précédente et on
          croirait que le filtre n'a rien fait.
          Elle ignore volontairement `page` : charger la suite doit allonger la
          grille sous les yeux du client, pas la remplacer par un squelette. */}
      <Suspense
        key={versUrl(chemin, { ...filtres, page: 1 })}
        fallback={<SqueletteGrille cle="grille" />}
      >
        <SectionGrille
          univers={univers}
          idsCategories={
            categorie ? [categorie.id, ...categorie.enfants.map((enfant) => enfant.id)] : undefined
          }
          filtres={filtres}
          chemin={chemin}
        />
      </Suspense>
    </div>
  );
}

/** La grille elle-même : la seule partie qui attend la base. */
async function SectionGrille({
  univers,
  idsCategories,
  filtres,
  chemin,
}: {
  univers: Univers;
  idsCategories?: readonly string[];
  filtres: FiltresCatalogue;
  chemin: string;
}) {
  const [t, locale] = await Promise.all([getTranslations('catalogue'), getLocale()]);
  // « Réessayer » et « Chargement… » sont déjà dans l'espace commun : les
  // redire ici, c'est se retrouver avec deux formulations à traduire.
  const tCommun = await getTranslations('commun');
  const grille = await listerProduits({ univers, idsCategories, filtres });

  if (grille.indisponible) {
    return (
      <EtatVide icone={<RotateCw aria-hidden className="size-8 text-primary" />}>
        <p>{t('indisponible')}</p>
        {/* Lien natif et non `next/link` : il faut une vraie requête au
            serveur, pas une navigation servie depuis le cache du routeur. */}
        <a
          href={`/${locale}${chemin}`}
          className="touch-48 mt-4 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <RotateCw aria-hidden className="size-5" />
          {tCommun('reessayer')}
        </a>
      </EtatVide>
    );
  }

  if (grille.produits.length === 0) {
    const filtre = aMoinsUnFiltre(filtres);

    return (
      <EtatVide
        icone={
          filtre ? (
            <SearchX aria-hidden className="size-8 text-primary" />
          ) : (
            <PackageOpen aria-hidden className="size-8 text-primary" />
          )
        }
      >
        <p>{filtre ? t('aucunResultat') : t('catalogueAVenir')}</p>
        {filtre ? (
          <a
            href={`/${locale}${versUrl(chemin, { tri: filtres.tri })}`}
            className="touch-48 mt-4 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('effacer')}
          </a>
        ) : null}
      </EtatVide>
    );
  }

  return (
    <>
      {/* `aria-live` : au défilement infini, le nombre de produits affichés
          change sans rechargement — autrement, rien ne l'annonce. */}
      <p aria-live="polite" className="mt-5 text-sm text-muted-foreground">
        {t('compteur', { affiches: grille.produits.length, total: grille.total })}
      </p>

      <div className="mt-3">
        <GrilleProduits produits={grille.produits} prixFlash={grille.prixFlash} />
      </div>

      {grille.pageSuivante ? (
        <ChargerPlus
          href={versUrl(chemin, { ...filtres, page: grille.pageSuivante })}
          libelle={t('chargerPlus')}
          libelleEnCours={tCommun('chargement')}
        />
      ) : null}
    </>
  );
}

/** Même mise en page pour « rien trouvé », « rien encore » et « base muette ». */
function EtatVide({ icone, children }: { icone: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="mt-8 flex flex-col items-center rounded-card border border-border bg-background px-6 py-12 text-center">
      <div className="flex size-16 items-center justify-center rounded-pill bg-soft">{icone}</div>
      <div className="mt-4 max-w-prose text-muted-foreground">{children}</div>
    </div>
  );
}
