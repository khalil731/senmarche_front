import { Link } from '@/i18n/navigation';

import { getTranslations } from 'next-intl/server';

import type { FiltresCatalogue } from '@/features/catalog/filtres';
import { versUrl } from '@/features/catalog/filtres';
import type { CategorieArbre, CategorieCatalogue } from '@/features/catalog/liste';

/**
 * Navigation par catégories, en puces défilantes (tâche 1.3).
 *
 * Deux rangées au plus : les grandes familles, puis les sous-catégories de
 * celle qui est ouverte. C'est ce qui tient sur un écran de 360 px — un menu
 * arborescent déplié y serait illisible, et un `<select>` cacherait au client
 * ce qu'il peut acheter.
 *
 * Chaque puce est un vrai lien : la catégorie vit dans l'URL (`/marche/fruits`),
 * donc ça marche sans JS, ça se partage et ça se met en favori. Les filtres en
 * cours sont reportés dans le lien — on ne perd pas « local » et « en promo »
 * en changeant de rayon — mais la pagination repart à la première page.
 */
export async function ChipsCategories({
  categories,
  chemin,
  slugActif,
  filtres,
}: {
  categories: readonly CategorieArbre[];
  /** Racine de l'univers : `/marche` ou `/beaute`. */
  chemin: string;
  /** Catégorie ouverte, racine ou sous-catégorie. */
  slugActif?: string;
  filtres: FiltresCatalogue;
}) {
  const t = await getTranslations('catalogue');

  // Rien à proposer : univers dont le catalogue n'est pas encore saisi. Une
  // rangée de puces vide ne dirait rien de plus que l'absence de rangée.
  if (categories.length === 0) return null;

  const racineActive = categories.find(
    (categorie) =>
      categorie.slug === slugActif || categorie.enfants.some((enfant) => enfant.slug === slugActif),
  );

  /** Lien d'une puce : la racine de l'univers, ou une catégorie. */
  const lien = (slug?: string) =>
    versUrl(slug ? `${chemin}/${slug}` : chemin, { ...filtres, page: 1 });

  return (
    <nav aria-label={t('categoriesLabel')} className="mt-6">
      <Rangee>
        <Puce href={lien()} libelle={t('toutes')} actif={!slugActif} />
        {categories.map((categorie) => (
          <Puce
            key={categorie.id}
            href={lien(categorie.slug)}
            libelle={categorie.name}
            libelleWo={categorie.nameWo}
            actif={categorie.slug === slugActif}
          />
        ))}
      </Rangee>

      {racineActive && racineActive.enfants.length > 0 ? (
        <Rangee>
          <Puce
            href={lien(racineActive.slug)}
            libelle={t('toutDans', { categorie: racineActive.name })}
            actif={racineActive.slug === slugActif}
            secondaire
          />
          {racineActive.enfants.map((enfant: CategorieCatalogue) => (
            <Puce
              key={enfant.id}
              href={lien(enfant.slug)}
              libelle={enfant.name}
              libelleWo={enfant.nameWo}
              actif={enfant.slug === slugActif}
              secondaire
            />
          ))}
        </Rangee>
      ) : null}
    </nav>
  );
}

/**
 * Rangée défilante. Même débordement volontaire que les carrousels de
 * l'accueil : une puce coupée au bord dit qu'il y en a d'autres à droite.
 */
function Rangee({ children }: { children: React.ReactNode }) {
  return (
    <ul className="defilement-discret -mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:-mx-6 sm:px-6">
      {children}
    </ul>
  );
}

function Puce({
  href,
  libelle,
  libelleWo,
  actif,
  secondaire,
}: {
  href: string;
  libelle: string;
  libelleWo?: string | null;
  actif: boolean;
  /** Rangée des sous-catégories : un cran plus discret que les grandes familles. */
  secondaire?: boolean;
}) {
  return (
    <li className="shrink-0">
      <Link
        href={href}
        // `aria-current` et non la seule couleur : la catégorie ouverte doit
        // s'entendre au lecteur d'écran autant qu'elle se voit (règle n° 7).
        aria-current={actif ? 'page' : undefined}
        className={`touch-48 inline-flex items-center gap-1 rounded-pill border px-4 font-semibold transition-colors duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
          secondaire ? 'text-sm' : ''
        } ${
          actif
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-background text-foreground hover:bg-soft'
        }`}
      >
        {libelle}
        {libelleWo ? (
          <span lang="wo" className="font-normal opacity-70">
            {libelleWo}
          </span>
        ) : null}
      </Link>
    </li>
  );
}
