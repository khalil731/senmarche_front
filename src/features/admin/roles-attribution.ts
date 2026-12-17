import type { Role } from '@/generated/prisma/client';
import { ROLES_SUPERVISION, aLeRole } from '@/features/auth/roles';

/**
 * Qui peut donner quel rôle (tâche 3.6).
 *
 * Règles pures, donc testées, parce qu'une erreur ici se paie cher dans les
 * deux sens : un rôle donné par erreur ouvre le dashboard, un rôle retiré par
 * erreur en ferme la porte à tout le monde.
 *
 *   - `CLIENT` est le socle : il ne se retire pas, tout le monde commande ;
 *   - `ADMIN` et `SUPER_ADMIN` ne sont donnés que par un `SUPER_ADMIN` ;
 *   - personne ne se retire à soi-même un rôle de supervision, et personne ne
 *     se bloque soi-même : c'est ainsi qu'on se verrouille dehors un vendredi
 *     soir.
 */

export const ROLES_ATTRIBUABLES = [
  'CLIENT',
  'VENDEUR',
  'AGENT',
  'LIVREUR',
  'GESTIONNAIRE',
  'ADMIN',
  'SUPER_ADMIN',
] as const satisfies Role[];

/** Rôles qu'un `SUPER_ADMIN` seul peut accorder ou retirer. */
export const ROLES_RESERVES_SUPER_ADMIN = ['ADMIN', 'SUPER_ADMIN'] as const satisfies Role[];

export type RefusRoles =
  | 'role-inconnu'
  | 'reserve-super-admin'
  | 'client-obligatoire'
  | 'auto-retrait'
  | 'aucun-changement';

/** Liste des rôles que cet acteur peut manipuler. */
export function rolesAttribuables(rolesActeur: readonly string[]): Role[] {
  const reserves = ROLES_RESERVES_SUPER_ADMIN as readonly string[];
  if (rolesActeur.includes('SUPER_ADMIN')) return [...ROLES_ATTRIBUABLES];
  return ROLES_ATTRIBUABLES.filter((role) => !reserves.includes(role));
}

/**
 * Vérifie une demande de changement de rôles.
 *
 * `cibleEstActeur` dit si la personne modifie son propre compte : on la laisse
 * s'ajouter des rôles (c'est sans danger), jamais s'en retirer un de
 * supervision.
 */
export function changementRolesAutorise(entree: {
  rolesActeur: readonly string[];
  rolesAvant: readonly string[];
  rolesApres: readonly string[];
  cibleEstActeur: boolean;
}): { ok: true; roles: Role[] } | { ok: false; raison: RefusRoles } {
  const connus = ROLES_ATTRIBUABLES as readonly string[];
  if (entree.rolesApres.some((role) => !connus.includes(role))) {
    return { ok: false, raison: 'role-inconnu' };
  }
  if (!entree.rolesApres.includes('CLIENT')) {
    return { ok: false, raison: 'client-obligatoire' };
  }

  const avant = new Set(entree.rolesAvant);
  const apres = new Set(entree.rolesApres);
  const touches = [...new Set([...entree.rolesAvant, ...entree.rolesApres])].filter(
    (role) => avant.has(role) !== apres.has(role),
  );
  if (touches.length === 0) return { ok: false, raison: 'aucun-changement' };

  const autorises = rolesAttribuables(entree.rolesActeur).map(String);
  if (touches.some((role) => !autorises.includes(role))) {
    return { ok: false, raison: 'reserve-super-admin' };
  }

  if (entree.cibleEstActeur) {
    const perdus = touches.filter((role) => avant.has(role) && !apres.has(role));
    if (perdus.some((role) => (ROLES_SUPERVISION as readonly string[]).includes(role))) {
      return { ok: false, raison: 'auto-retrait' };
    }
  }

  return { ok: true, roles: [...apres] as Role[] };
}

/** Un compte de supervision ne se bloque pas lui-même. */
export function blocageAutorise(entree: {
  rolesActeur: readonly string[];
  cibleEstActeur: boolean;
  bloquer: boolean;
}): boolean {
  if (entree.cibleEstActeur && entree.bloquer) return false;
  return aLeRole(entree.rolesActeur, ROLES_SUPERVISION);
}
