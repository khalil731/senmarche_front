import type { Role } from '@/generated/prisma/client';

/**
 * Rôles et règle d'appartenance (tâche 3.1, règle n° 4).
 *
 * Fichier **pur** : aucune session, aucun accès base, aucun `next/headers`. Il
 * est donc importable par une tâche planifiée, par un test, et par le fichier
 * `roles-serveur.ts` qui, lui, lit la session. Les listes vivent ici et nulle
 * part ailleurs : un rôle ajouté à un écran ne doit jamais se retrouver recopié
 * dans une Server Action.
 */

/** Accès au dashboard et aux décisions sur une commande. */
export const ROLES_ADMIN = ['GESTIONNAIRE', 'ADMIN', 'SUPER_ADMIN'] as const satisfies Role[];

/** Ajoute l'agent terrain : saisie de fiches, prix d'achat, fournisseurs. */
export const ROLES_CATALOGUE = [
  'AGENT',
  'GESTIONNAIRE',
  'ADMIN',
  'SUPER_ADMIN',
] as const satisfies Role[];

/** Réservé aux opérations sensibles : rôles, blocage, paramètres. */
export const ROLES_SUPERVISION = ['ADMIN', 'SUPER_ADMIN'] as const satisfies Role[];

/** Tournées et preuves de livraison. */
export const ROLES_LIVRAISON = ['LIVREUR'] as const satisfies Role[];

export type Acteur = {
  permissions?: import('../admin/permissions').ActionAgent[];
  id: string;
  roles: Role[];
};

export type ResultatRole =
  | { autorise: true; acteur: Acteur }
  | { autorise: false; raison: 'anonyme' | 'bloque' | 'interdit' };

/**
 * Le compte de la commanditaire : il passe **tous** les contrôles.
 *
 * C'est la seule exception à la règle « pas de hiérarchie » ci-dessous, et
 * elle est voulue : la propriétaire de Sen Marché doit pouvoir ouvrir
 * n'importe quel écran de son application sans qu'on lui attribue à la main
 * six rôles de plus. Un `ADMIN` ordinaire, lui, reste borné à ses listes.
 *
 * Conséquence à garder en tête : un `SUPER_ADMIN` voit aussi l'espace
 * livreur. Il y verra une tournée vide, puisque les tournées sont filtrées par
 * `courierId` — passer un contrôle de rôle n'a jamais donné accès aux données
 * de quelqu'un d'autre.
 */
export const ROLE_TOUT_PUISSANT = 'SUPER_ADMIN' satisfies Role;

/**
 * Appartenance à l'un des rôles autorisés.
 *
 * Sans hiérarchie, à une exception près (`ROLE_TOUT_PUISSANT`) : un `ADMIN` ne
 * passe pas un contrôle `['LIVREUR']`. L'espace livreur montre « mes
 * tournées » ; un administrateur qui veut les voir passe par le dashboard, pas
 * par l'écran du livreur.
 */
export function aLeRole(rolesActeur: readonly string[], rolesAutorises: readonly string[]) {
  if (rolesActeur.includes(ROLE_TOUT_PUISSANT)) return true;
  return rolesActeur.some((role) => rolesAutorises.includes(role));
}
