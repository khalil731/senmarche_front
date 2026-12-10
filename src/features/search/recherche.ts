import { Prisma } from '@/generated/prisma/client';

import { CHAMPS_VIGNETTE_PRODUIT, type ProduitVignette } from '@/features/catalog/vignette';
import { publicProductWhere } from '@/features/catalog/visibility';
import type { PlatVignette } from '@/features/catalog/accueil';
import { prisma } from '@/lib/prisma';

const LIMITE_SUGGESTIONS = 5;
const LIMITE_CANDIDATS = 60;

const SYNONYMES: Record<string, string[]> = {
  ceeb: ['riz'],
  thieb: ['riz'],
  'ceeb jen': ['ceebu jën', 'riz'],
  'tiebou dieune': ['ceebu jën', 'riz'],
  thieboudienne: ['ceebu jën', 'riz'],
  'riz au poisson': ['ceebu jën'],
};

function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr-SN')
    .replace(/[’']/g, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function termesRecherche(requete: string): string[] {
  const terme = requete.trim().slice(0, 80);
  const termes = [terme];
  for (const synonyme of SYNONYMES[normaliser(terme)] ?? []) termes.push(synonyme);
  return [...new Set(termes.filter((valeur) => valeur.length > 0))];
}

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
      similarity(public.search_unaccent(lower(coalesce("nameWo", ''))), public.search_unaccent(lower(${terme})))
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
  const q = requete.trim().slice(0, 80);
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
              nameWo: true,
              prepMinutes: true,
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

export function libelleSynonyme(requete: string): string | null {
  const synonymes = SYNONYMES[normaliser(requete.trim().slice(0, 80))];
  return synonymes?.[0] ?? null;
}
