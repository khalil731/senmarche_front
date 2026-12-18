import { Prisma } from '@/generated/prisma/client';

import { CHAMPS_VIGNETTE_PRODUIT, type ProduitVignette } from '@/features/catalog/vignette';
import { publicProductWhere } from '@/features/catalog/visibility';
import type { PlatVignette } from '@/features/catalog/accueil';
import { LONGUEUR_MAX_REQUETE, termesRecherche } from '@/features/search/synonymes';
import { prisma } from '@/lib/prisma';

const LIMITE_SUGGESTIONS = 5;
const LIMITE_CANDIDATS = 60;

/**
 * Score donné quand le terme apparaît tel quel dans le nom.
 *
 * Il doit dépasser toute ressemblance trigramme (qui plafonne à 1 mais reste
 * en pratique sous 0,6 sur ces noms courts), sinon le bruit passe devant :
 * « thiebou » ressemble à « Thiou » à 0,40 et à « Thiéré » à 0,36, alors que
 * son synonyme « riz » n'atteint que 0,26 sur « Riz au poisson » — le plat
 * cherché arrivait donc troisième. Une correspondance littérale est un signal
 * plus sûr qu'une distance d'édition : elle passe devant.
 */
const SCORE_SOUS_CHAINE = 0.9;

type Candidat = { id: string; score: number };
export type SuggestionRecherche =
  { type: 'produit'; produit: ProduitVignette } | { type: 'plat'; plat: PlatVignette };
type PlatResultat = PlatVignette;

export type ResultatsRecherche =
  | { etat: 'disponible'; produits: ProduitVignette[]; plats: PlatResultat[] }
  | { etat: 'indisponible'; produits: []; plats: [] };

async function chercherCandidats(table: 'Product' | 'Dish', termes: string[]) {
  const conditions = termes.map(
    (terme) => Prisma.sql`(
      public.search_unaccent(lower("name")) % public.search_unaccent(lower(${terme}))
      OR public.search_unaccent(lower("slug")) % public.search_unaccent(lower(${terme}))
      OR public.search_unaccent(lower(coalesce("nameWo", ''))) % public.search_unaccent(lower(${terme}))
      OR position(public.search_unaccent(lower(${terme})) in public.search_unaccent(lower("name"))) > 0
      OR position(public.search_unaccent(lower(${terme})) in public.search_unaccent(lower(coalesce("nameWo", '')))) > 0
    )`,
  );
  const scores = termes.map(
    (terme) => Prisma.sql`GREATEST(
      similarity(public.search_unaccent(lower("name")), public.search_unaccent(lower(${terme}))),
      similarity(public.search_unaccent(lower("slug")), public.search_unaccent(lower(${terme}))),
      similarity(public.search_unaccent(lower(coalesce("nameWo", ''))), public.search_unaccent(lower(${terme}))),
      CASE
        WHEN position(public.search_unaccent(lower(${terme})) in public.search_unaccent(lower("name"))) > 0
          OR position(public.search_unaccent(lower(${terme})) in public.search_unaccent(lower(coalesce("nameWo", '')))) > 0
        THEN ${Prisma.raw(SCORE_SOUS_CHAINE.toFixed(2))}::real
        ELSE 0::real
      END
    )`,
  );

  // Le nom de table provient d'une union fermée, jamais de la requête HTTP.
  const tableSql = table === 'Product' ? Prisma.raw('"Product"') : Prisma.raw('"Dish"');
  return prisma.$queryRaw<Candidat[]>(Prisma.sql`
    SELECT "id", GREATEST(${Prisma.join(scores)}) AS "score"
    FROM ${tableSql}
    WHERE ${Prisma.join(conditions, ' OR ')}
    ORDER BY "score" DESC
    LIMIT ${LIMITE_CANDIDATS}
  `);
}

/** Recherche tolérante aux fautes, avec listes blanches lors de la lecture publique. */
export async function rechercher(
  requete: string,
  limite = LIMITE_SUGGESTIONS,
): Promise<ResultatsRecherche> {
  const q = requete.trim().slice(0, LONGUEUR_MAX_REQUETE);
  if (q.length < 2) return { etat: 'disponible', produits: [], plats: [] };

  try {
    const termes = termesRecherche(q);
    const [candidatsProduits, candidatsPlats] = await Promise.all([
      chercherCandidats('Product', termes),
      chercherCandidats('Dish', termes),
    ]);

    // `publicProductWhere()` reste l'unique garde de visibilité des produits.
    // Le SQL trigramme ne renvoie que des identifiants, jamais de champs publics.
    const [produitsVisibles, platsActifs] = await Promise.all([
      candidatsProduits.length
        ? prisma.product.findMany({
            where: {
              AND: [publicProductWhere(), { id: { in: candidatsProduits.map(({ id }) => id) } }],
            },
            select: CHAMPS_VIGNETTE_PRODUIT,
          })
        : [],
      candidatsPlats.length
        ? prisma.dish.findMany({
            where: { isActive: true, id: { in: candidatsPlats.map(({ id }) => id) } },
            select: {
              id: true,
              slug: true,
              name: true,
              image:true,prepMinutes: true,
              budgetLevel: true,
            },
          })
        : [],
    ]);

    const produitsParId = new Map(produitsVisibles.map((produit) => [produit.id, produit]));
    const platsParId = new Map(platsActifs.map((plat) => [plat.id, plat]));
    const produits = candidatsProduits
      .flatMap(({ id }) => {
        const produit = produitsParId.get(id);
        return produit ? [produit] : [];
      })
      .slice(0, limite);
    const plats = candidatsPlats
      .flatMap(({ id }) => {
        const plat = platsParId.get(id);
        return plat ? [plat] : [];
      })
      .slice(0, limite);

    return { etat: 'disponible', produits, plats };
  } catch (erreur) {
    console.error('[recherche] recherche indisponible', erreur);
    return { etat: 'indisponible', produits: [], plats: [] };
  }
}

export { libelleSynonyme, LONGUEUR_MAX_REQUETE, normaliser } from '@/features/search/synonymes';
