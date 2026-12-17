/**
 * Dictionnaire de synonymes de la recherche (tâche 1.7).
 *
 * Le trigramme cherche déjà sur `name` **et** `nameWo` : « tamaate », « ceeb »
 * ou « jaxatu » trouvent leur produit sans rien ajouter ici, puisque le seed
 * renseigne `nomWolof` pour chaque fiche. Ce fichier ne sert donc qu'aux mots
 * qui ne ressemblent à aucune des deux colonnes :
 *
 * 1. les **orthographes de la rue** — un même mot wolof s'écrit « thiof »,
 *    « cof », « tiof » selon qui tape ; la graphie officielle est dans la base,
 *    pas dans les habitudes ;
 * 2. les **mots qui désignent autre chose que leur traduction** — « kandia »
 *    veut dire gombo, mais celui qui le tape cherche le plat ;
 * 3. les **noms de plats** qui ne partagent aucune lettre avec leurs
 *    ingrédients (« mafé » → arachide).
 *
 * Clé : la requête **normalisée** (sans accent, en minuscules, apostrophes
 * devenues des espaces) — voir `normaliser()`. Écrire « nététou » en clé ne
 * servirait à rien : la clé cherchée serait « netetou ».
 *
 * Valeur : les termes réellement envoyés au trigramme. Ils doivent exister dans
 * le catalogue (`data/produits-marche.json`, `data/plats.json`), sinon le
 * synonyme ne ramène rien.
 *
 * ⚠️ Wolof à faire relire par une locutrice (question 1.4 du document de
 * cadrage, sans réponse à ce jour) : les graphies ci-dessous viennent des
 * usages écrits courants, pas d'une validation linguistique.
 */
export const SYNONYMES: Record<string, readonly string[]> = {
  // — Plats : graphies courantes du ceebu jën ------------------------------
  // Le mot seul, sans « dieune », est ce qui se tape le plus. Aucune de ces
  // graphies ne ressemble à « ceebu jen » ni à « riz au poisson » pour le
  // trigramme : « thiebou » ramenait Thiou et Thiéré, et « tiebou » rien du
  // tout (mesuré le 17 déc. 2026 : 0,18 au mieux, sous le seuil de 0,3).
  ceeb: ['riz'],
  ceebu: ['riz'],
  thieb: ['riz'],
  thiebou: ['riz'],
  tieb: ['riz'],
  tiebou: ['riz'],
  tiep: ['riz'],
  cheb: ['riz'],
  chebou: ['riz'],
  'ceeb jen': ['ceebu jën', 'riz'],
  'tiebou dieune': ['ceebu jën', 'riz'],
  'thiebou dieune': ['ceebu jën', 'riz'],
  thieboudienne: ['ceebu jën', 'riz'],
  tieboudienne: ['ceebu jën', 'riz'],
  // Même mot avec un seul n : « thiéboudiène » se normalise en
  // « thieboudiene » et ne tombait donc sur aucune clé.
  thieboudiene: ['ceebu jën', 'riz'],
  tieboudiene: ['ceebu jën', 'riz'],
  'riz au poisson': ['ceebu jën'],
  'ceeb yapp': ['ceebu yàpp', 'riz à la viande'],
  'tiebou yapp': ['ceebu yàpp', 'riz à la viande'],

  // — Plats : sauces et ragoûts -------------------------------------------
  maffe: ['mafé', "pâte d'arachide"],
  mafe: ["pâte d'arachide"],
  maafe: ['mafé'],
  'sauce arachide': ['mafé', "pâte d'arachide"],
  kandia: ['sauce gombo', 'gombo'],
  kandja: ['sauce gombo', 'gombo'],
  kanja: ['sauce gombo', 'gombo'],
  'soupou kandia': ['sauce gombo', 'gombo'],
  'soupe kandia': ['sauce gombo', 'gombo'],
  'supu kanja': ['sauce gombo'],
  kaldu: ['caldou'],
  'ceeb ak cu': ['thiou'],
  tiou: ['thiou'],
  'bassi salte': ['couscous de mil'],
  'baasi salte': ['bassi salté'],
  akara: ['accara', 'niébé'],
  accara: ['niébé'],
  degue: ['thiakry', 'lait caillé'],
  dege: ['thiakry', 'lait caillé'],
  thiacry: ['thiakry'],
  cakri: ['thiakry'],
  laax: ['lakh', 'mil'],
  ngalax: ['ngalakh'],
  cere: ['couscous de mil', 'thiéré'],
  thiere: ['couscous de mil'],
  tiere: ['couscous de mil'],

  // — Céréales, huiles, condiments ----------------------------------------
  'ceebu reew mi': ['riz local'],
  'riz local': ['riz local de la vallée'],
  diw: ['huile'],
  diwlin: ['huile végétale'],
  diwtiir: ['huile de palme'],
  'diw tiir': ['huile de palme'],
  tigadege: ["pâte d'arachide"],
  'tiga dege': ["pâte d'arachide"],
  tiga: ["pâte d'arachide", 'arachide'],
  gerte: ['arachide'],
  guerte: ['arachide'],
  netetu: ['nététou'],
  nete: ['nététou'],
  xorom: ['sel'],
  khorom: ['sel'],
  poobar: ['poivre'],
  suukar: ['sucre'],
  soukar: ['sucre'],
  sankhal: ['mil concassé'],
  sanxal: ['mil concassé'],
  arraw: ['granulés de mil'],
  araw: ['granulés de mil'],

  // — Poissons et viandes --------------------------------------------------
  jen: ['poisson'],
  dien: ['poisson'],
  dieune: ['poisson'],
  cof: ['thiof', 'mérou'],
  tiof: ['thiof'],
  geej: ['poisson séché', 'guedj'],
  gedj: ['poisson séché', 'guedj'],
  ketiakh: ['poisson fumé', 'kéthiakh'],
  ketiax: ['poisson fumé'],
  kethiak: ['poisson fumé'],
  yapp: ['viande'],
  yap: ['viande'],
  'yappu nag': ['viande de bœuf'],
  'yapu nag': ['viande de bœuf'],
  'yappu xar': ['viande de mouton'],
  ganaar: ['poulet'],
  ganar: ['poulet'],
  guinar: ['poulet'],

  // — Légumes, fruits, boissons -------------------------------------------
  tamate: ['tomate'],
  tomat: ['tomate'],
  soble: ['oignon'],
  sobble: ['oignon'],
  kaani: ['piment'],
  kani: ['piment'],
  nambi: ['manioc'],
  gnambi: ['manioc'],
  diakhatou: ['aubergine amère', 'jaxatu'],
  djakhatou: ['aubergine amère', 'jaxatu'],
  'aubergine amere': ['jaxatu'],
  buy: ['pain de singe', 'bouye'],
  bouy: ['pain de singe', 'bouye'],
  nebeday: ['moringa'],
  bisap: ['bissap'],
  'oseille de guinee': ['bissap'],
  soow: ['lait caillé'],
  sow: ['lait caillé'],
  nebbe: ['niébé'],
  mburu: ['pain'],
  mbourou: ['pain'],
  'pain de singe': ['bouye'],
};

/** Au-delà, la requête est du bruit : on tronque avant d'atteindre la base. */
export const LONGUEUR_MAX_REQUETE = 80;

export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr-SN')
    .replace(/[’']/g, ' ')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Requête de l'utilisateur, plus ses synonymes connus, sans doublon. */
export function termesRecherche(requete: string): string[] {
  const terme = requete.trim().slice(0, LONGUEUR_MAX_REQUETE);
  const termes = [terme];
  for (const synonyme of SYNONYMES[normaliser(terme)] ?? []) termes.push(synonyme);
  return [...new Set(termes.filter((valeur) => valeur.length > 0))];
}

export function libelleSynonyme(requete: string): string | null {
  const synonymes = SYNONYMES[normaliser(requete.trim().slice(0, LONGUEUR_MAX_REQUETE))];
  return synonymes?.[0] ?? null;
}
