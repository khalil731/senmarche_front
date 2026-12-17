import {
  ROLES_ADMIN,
  ROLES_CATALOGUE,
  ROLES_LIVRAISON,
  ROLES_SUPERVISION,
  aLeRole,
} from '@/features/auth/roles';

/**
 * Sections du dashboard et rôles qui y ont droit (tâche 3.1).
 *
 * Table unique et **pure** : la navigation affichée et la garde de chaque page
 * lisent la même ligne. Un écran qui n'est pas listé ici n'existe pas pour la
 * navigation ; un rôle retiré d'une ligne perd l'écran et son lien du même
 * coup. C'est la navigation qui suit les droits, jamais l'inverse.
 *
 * Masquer un lien n'est pas protéger une page : chaque page appelle en plus
 * `requireRole()` avec les mêmes rôles (`rolesSection()` les lui donne).
 */
export const SECTIONS_ADMIN = [
  { cle: 'tableauDeBord', href: '/admin', roles: ROLES_ADMIN, icone: 'jauge' },
  { cle: 'commandes', href: '/admin/commandes', roles: ROLES_ADMIN, icone: 'panier' },
  { cle: 'produits', href: '/admin/produits', roles: ROLES_CATALOGUE, icone: 'boite' },
  { cle: 'plats', href: '/admin/plats', roles: ROLES_CATALOGUE, icone: 'marmite' },
  { cle: 'reclamations', href: '/admin/reclamations', roles: ROLES_ADMIN, icone: 'alerte' },
  { cle: 'promotions', href: '/admin/promotions', roles: ROLES_ADMIN, icone: 'etiquette' },
  { cle: 'fidelite', href: '/admin/fidelite', roles: ROLES_ADMIN, icone: 'etoile' },
  { cle: 'utilisateurs', href: '/admin/utilisateurs', roles: ROLES_SUPERVISION, icone: 'personnes' },
  { cle: 'journal', href: '/admin/journal', roles: ROLES_SUPERVISION, icone: 'historique' },
] as const;

export type SectionAdmin = (typeof SECTIONS_ADMIN)[number];

/** Tous les rôles qui ouvrent au moins une section : la garde du layout. */
export const ROLES_DASHBOARD = [...new Set(SECTIONS_ADMIN.flatMap((s) => [...s.roles]))];

/** Sections visibles pour un acteur, dans l'ordre de la table. */
export function sectionsVisibles(rolesActeur: readonly string[]): SectionAdmin[] {
  return SECTIONS_ADMIN.filter((section) => aLeRole(rolesActeur, section.roles));
}

/** Rôles exigés par une section, pour que sa page garde les mêmes. */
export function rolesSection(cle: SectionAdmin['cle']) {
  const section = SECTIONS_ADMIN.find((s) => s.cle === cle);
  if (!section) throw new Error(`Section d'administration inconnue : ${cle}`);
  return section.roles;
}

/**
 * L'espace livreur n'est pas une section du dashboard.
 *
 * Il a son propre groupe de routes (`/livreur`, tâche 3.10) : un livreur voit
 * ses tournées, jamais le chiffre d'affaires ni les autres commandes.
 */
export const ROLES_ESPACE_LIVREUR = ROLES_LIVRAISON;
