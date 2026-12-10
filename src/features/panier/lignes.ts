/**
 * Lignes de panier — logique pure, sans React ni navigateur.
 *
 * Le panier complet (persistance serveur, fusion connecté/non connecté, frais
 * de livraison par zone, minimum de commande) est la tâche 2.5. Ici on ne
 * couvre que ce dont la tâche 1.4 a besoin : savoir ce que contient le panier
 * pour que le bouton « + » d'une carte produit fasse quelque chose de vrai, et
 * que le compteur de l'en-tête affiche un nombre juste.
 *
 * Tout est écrit en fonctions pures sur un tableau immuable pour que cette
 * logique soit testable sans monter de composant — et réutilisable telle quelle
 * quand 2.5 branchera le serveur par-dessus.
 *
 * Règle n° 1 de CLAUDE.md : les montants sont des entiers de FCFA.
 */
import { assertFcfa } from '@/lib/money';

/**
 * Un article dans le panier.
 *
 * Le prix est recopié dans la ligne au moment de l'ajout, et non relu depuis le
 * produit : entre la mise au panier et le paiement, un gestionnaire peut très
 * bien changer le prix public. Le montant qui fera foi reste celui calculé par
 * le serveur à la commande (tâche 2.5) — cette copie ne sert qu'à afficher un
 * total cohérent avec ce que la personne vient de voir sur la carte.
 *
 * Aucun champ sensible ici : ni `costPrice`, ni `partnerId`. Le panier vit dans
 * le navigateur, donc tout ce qu'on y met est public par construction.
 */
export type LignePanier = {
  produitId: string;
  slug: string;
  nom: string;
  /** Unité de vente (« tas », « kg », « sachet »), telle qu'affichée. */
  unite: string;
  /** Prix unitaire en FCFA au moment de l'ajout, promotions comprises. */
  prixUnitaire: number;
  quantite: number;
};

/** Plafond par ligne : au-delà, c'est une commande de gros, pas un panier. */
export const QUANTITE_MAX_PAR_LIGNE = 99;

/**
 * Ajoute une quantité d'un produit, ou incrémente la ligne existante.
 *
 * L'ajout d'un produit déjà présent ne crée pas une deuxième ligne : au marché
 * on dit « deux tas de tomates », pas « un tas, et encore un tas ». Le prix de
 * la ligne existante est conservé — si le produit était en vente flash quand il
 * a été mis au panier, la personne garde ce prix tant qu'elle ne vide pas sa
 * ligne.
 */
export function ajouterLigne(
  lignes: readonly LignePanier[],
  article: Omit<LignePanier, 'quantite'>,
  quantite = 1,
): LignePanier[] {
  assertFcfa(article.prixUnitaire);
  if (!Number.isInteger(quantite) || quantite < 1) {
    throw new Error(`Quantité invalide : ${quantite}`);
  }

  const existante = lignes.find((ligne) => ligne.produitId === article.produitId);
  if (!existante) {
    return [...lignes, { ...article, quantite: Math.min(quantite, QUANTITE_MAX_PAR_LIGNE) }];
  }

  return lignes.map((ligne) =>
    ligne.produitId === article.produitId
      ? { ...ligne, quantite: Math.min(ligne.quantite + quantite, QUANTITE_MAX_PAR_LIGNE) }
      : ligne,
  );
}

/**
 * Fixe la quantité d'une ligne. Une quantité à 0 (ou moins) retire la ligne :
 * c'est ce qu'attend un sélecteur « − » quand on descend sous 1.
 */
export function definirQuantite(
  lignes: readonly LignePanier[],
  produitId: string,
  quantite: number,
): LignePanier[] {
  if (!Number.isInteger(quantite)) {
    throw new Error(`Quantité invalide : ${quantite}`);
  }
  if (quantite < 1) return retirerLigne(lignes, produitId);

  return lignes.map((ligne) =>
    ligne.produitId === produitId
      ? { ...ligne, quantite: Math.min(quantite, QUANTITE_MAX_PAR_LIGNE) }
      : ligne,
  );
}

export function retirerLigne(lignes: readonly LignePanier[], produitId: string): LignePanier[] {
  return lignes.filter((ligne) => ligne.produitId !== produitId);
}

/**
 * Nombre d'articles, pour la pastille de l'en-tête.
 *
 * On compte les articles et non les lignes : trois tas de tomates et un kilo
 * d'oignons, ça fait « 4 » sur la pastille. C'est ce que la personne a mis dans
 * son panier, pas le nombre de produits distincts.
 */
export function nombreArticles(lignes: readonly LignePanier[]): number {
  return lignes.reduce((total, ligne) => total + ligne.quantite, 0);
}

/** Total des lignes en FCFA, hors livraison (ajoutée en tâche 2.5). */
export function totalLignes(lignes: readonly LignePanier[]): number {
  return lignes.reduce((total, ligne) => total + ligne.prixUnitaire * ligne.quantite, 0);
}

/** Quantité d'un produit déjà au panier — 0 s'il n'y est pas. */
export function quantiteDe(lignes: readonly LignePanier[], produitId: string): number {
  return lignes.find((ligne) => ligne.produitId === produitId)?.quantite ?? 0;
}
