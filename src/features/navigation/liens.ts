/**
 * Source unique de la navigation principale.
 *
 * L'en-tête et la barre du bas montrent les mêmes destinations : les définir
 * deux fois, c'est se garantir qu'elles divergeront. Chaque entrée porte aussi
 * l'univers qu'elle active (règle n° 6 de CLAUDE.md : le thème vient de
 * `data-universe`, jamais d'une couleur écrite dans un composant).
 */

export type Univers = 'marche' | 'beaute';

export type LienNavigation = {
  /** Clé de traduction dans l'espace de noms `navigation`. */
  cle: string;
  href: string;
  /** Nom de l'icône Lucide, résolu dans `IconeNavigation`. */
  icone: 'accueil' | 'marche' | 'cuisine' | 'beaute' | 'compte';
  /** Univers appliqué quand on est dans cette section. */
  univers: Univers;
};

/** Les 5 entrées de la barre basse (design system § 6 : 5 icônes fixes). */
export const navigationPrincipale: readonly LienNavigation[] = [
  { cle: 'accueil', href: '/', icone: 'accueil', univers: 'marche' },
  { cle: 'marche', href: '/marche', icone: 'marche', univers: 'marche' },
  { cle: 'jeCuisine', href: '/je-cuisine', icone: 'cuisine', univers: 'marche' },
  { cle: 'beaute', href: '/beaute', icone: 'beaute', univers: 'beaute' },
  { cle: 'compte', href: '/compte', icone: 'compte', univers: 'marche' },
] as const;

/**
 * Destinations de l'en-tête qui ne sont pas dans la barre basse.
 *
 * `compte` pointe sur `/compte`, pas sur `/connexion` : la page décide
 * elle-même, côté serveur, de rediriger un visiteur non connecté vers la
 * connexion. L'icône mène donc à ses adresses quand on est connecté, sans
 * renvoyer au formulaire de connexion ceux qui le sont déjà.
 */
export const liensEntete = {
  recherche: '/recherche',
  panier: '/panier',
  compte: '/compte',
} as const;

/** Liens du pied de page (tâche 1.9). Chaque `cle` est traduite dans `piedDePage`. */
export const liensPiedDePage = [
  { cle: 'partenaires', href: '/partenaires' },
  { cle: 'devenirPartenaire', href: '/devenir-partenaire' },
  { cle: 'cgv', href: '/cgv' },
  { cle: 'confidentialite', href: '/confidentialite' },
  { cle: 'livraison', href: '/livraison' },
  { cle: 'remboursement', href: '/remboursement' },
  { cle: 'aide', href: '/aide' },
] as const;

/**
 * Univers déduit du chemin courant.
 *
 * Seule la section Beauté change l'habillage ; tout le reste (accueil, panier,
 * compte, « Je cuisine… ») reste dans les couleurs du Marché.
 */
export function universDepuisChemin(chemin: string): Univers {
  return chemin === '/beaute' || chemin.startsWith('/beaute/') ? 'beaute' : 'marche';
}

/**
 * Un lien est « actif » s'il correspond au chemin courant ou à l'une de ses
 * sous-pages. L'accueil est traité à part, sinon il serait actif partout.
 */
export function estLienActif(href: string, chemin: string): boolean {
  if (href === '/') return chemin === '/';
  return chemin === href || chemin.startsWith(`${href}/`);
}
