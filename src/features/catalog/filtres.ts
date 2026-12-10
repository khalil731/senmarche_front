/**
 * Filtres, tri et pagination d'une grille de catalogue (tâche 1.3).
 *
 * L'état de la grille vit dans l'URL, pas dans un `useState` : une liste de
 * courses filtrée « tomates locales en promo sous 500 FCFA » doit pouvoir se
 * partager sur WhatsApp, se mettre en favori et survivre à un retour arrière.
 * C'est aussi ce qui permet aux formulaires de filtre de fonctionner en
 * `method="get"`, donc sans une ligne de JS.
 *
 * Même schéma Zod côté serveur (lecture de `searchParams`) et côté navigateur
 * (règle n° 11). Une URL bricolée à la main ne doit jamais faire tomber la
 * page : chaque champ a un `.catch()` qui le ramène à sa valeur par défaut.
 */
import { z } from 'zod';

/** Tris proposés. L'ordre est celui du menu déroulant. */
export const TRIS = ['recommande', 'prix-croissant', 'prix-decroissant', 'nouveautes'] as const;
export type Tri = (typeof TRIS)[number];

export const TRI_PAR_DEFAUT: Tri = 'recommande';

/**
 * Taille d'une page de la grille.
 *
 * 24 = multiple de 2, 3 et 4, donc des rangées toujours pleines quelle que
 * soit la largeur d'écran (2 colonnes à 360 px, 4 à 1280 px).
 */
export const PRODUITS_PAR_PAGE = 24;

/**
 * Garde-fou de pagination : au-delà, l'utilisateur ne défile plus, il cherche
 * — et c'est la recherche (tâche 1.7) ou un filtre qu'il lui faut. Borner
 * évite surtout qu'un robot demande `?page=999999` et fasse lire 24 millions
 * de lignes à la base.
 */
export const PAGES_MAX = 25;

/** Prix maximum saisissable, pour ne pas laisser passer n'importe quel entier. */
const PRIX_MAX = 1_000_000;

/**
 * Champ prix : entier en FCFA (règle n° 1), ou rien.
 *
 * Le `preprocess` traite la chaîne vide comme une absence. C'est le cas normal
 * d'un formulaire GET : un champ prix laissé vide est quand même envoyé, et
 * `Number('')` vaut 0 — un `prixMax=0` ne renverrait aucun produit.
 */
const prixFacultatif = z
  .preprocess(
    (valeur) => (valeur === '' || valeur === null ? undefined : valeur),
    z.coerce.number().int().min(0).max(PRIX_MAX).optional(),
  )
  .catch(undefined);

/**
 * Case à cocher : seule la valeur `1` vaut vrai.
 *
 * Pas de `z.coerce.boolean()`, qui dirait vrai pour `local=0` comme pour
 * `local=false` — toute chaîne non vide y est vraie.
 */
const drapeau = z
  .literal('1')
  .optional()
  .transform((valeur) => valeur === '1')
  .catch(false);

export const schemaFiltresCatalogue = z
  .object({
    tri: z.enum(TRIS).catch(TRI_PAR_DEFAUT),
    prixMin: prixFacultatif,
    prixMax: prixFacultatif,
    /** Règle d'or du projet : mettre en avant ce qui est produit au Sénégal. */
    local: drapeau,
    promo: drapeau,
    gie: drapeau,
    page: z.coerce.number().int().min(1).max(PAGES_MAX).catch(1),
  })
  .transform((filtres) => {
    // Bornes inversées (« de 2000 à 500 ») : on remet dans l'ordre plutôt que
    // de renvoyer une grille vide sans explication.
    if (
      filtres.prixMin !== undefined &&
      filtres.prixMax !== undefined &&
      filtres.prixMin > filtres.prixMax
    ) {
      return { ...filtres, prixMin: filtres.prixMax, prixMax: filtres.prixMin };
    }
    return filtres;
  });

export type FiltresCatalogue = z.output<typeof schemaFiltresCatalogue>;

/** Noms des champs dans l'URL et dans les formulaires — une seule source. */
export const CHAMPS_FILTRE = {
  tri: 'tri',
  prixMin: 'prixMin',
  prixMax: 'prixMax',
  local: 'local',
  promo: 'promo',
  gie: 'gie',
  page: 'page',
} as const;

/**
 * Lit les filtres depuis les `searchParams` d'une page ou un `URLSearchParams`.
 *
 * Un paramètre répété (`?tri=a&tri=b`) arrive sous forme de tableau : le
 * schéma le refuse et le `.catch()` le ramène au défaut.
 */
export function lireFiltres(
  params: Record<string, string | string[] | undefined> | URLSearchParams,
): FiltresCatalogue {
  const brut =
    params instanceof URLSearchParams ? Object.fromEntries(params.entries()) : (params ?? {});

  return schemaFiltresCatalogue.parse(brut);
}

/**
 * Sérialise des filtres en paramètres d'URL, en omettant tout ce qui vaut le
 * défaut : l'URL partagée reste lisible (`/marche?local=1` plutôt que
 * `/marche?tri=recommande&local=1&promo=0&page=1`).
 */
export function versParametres(filtres: Partial<FiltresCatalogue>): URLSearchParams {
  const params = new URLSearchParams();

  if (filtres.tri && filtres.tri !== TRI_PAR_DEFAUT) params.set(CHAMPS_FILTRE.tri, filtres.tri);
  if (filtres.prixMin !== undefined) params.set(CHAMPS_FILTRE.prixMin, String(filtres.prixMin));
  if (filtres.prixMax !== undefined) params.set(CHAMPS_FILTRE.prixMax, String(filtres.prixMax));
  if (filtres.local) params.set(CHAMPS_FILTRE.local, '1');
  if (filtres.promo) params.set(CHAMPS_FILTRE.promo, '1');
  if (filtres.gie) params.set(CHAMPS_FILTRE.gie, '1');
  if (filtres.page !== undefined && filtres.page > 1) {
    params.set(CHAMPS_FILTRE.page, String(filtres.page));
  }

  return params;
}

/** `/marche`, `/marche?local=1`… — URL d'une grille avec ces filtres. */
export function versUrl(chemin: string, filtres: Partial<FiltresCatalogue>): string {
  const params = versParametres(filtres);
  const requete = params.toString();
  return requete ? `${chemin}?${requete}` : chemin;
}

/**
 * Un filtre restreint-il la grille ?
 *
 * Le tri n'en est pas un : il réordonne sans rien cacher. Sert à n'afficher le
 * bouton « Tout effacer » que quand il a un sens.
 */
export function aMoinsUnFiltre(filtres: FiltresCatalogue): boolean {
  return (
    filtres.local ||
    filtres.promo ||
    filtres.gie ||
    filtres.prixMin !== undefined ||
    filtres.prixMax !== undefined
  );
}
