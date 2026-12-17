import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

import type { Role } from '@/generated/prisma/client';
import { type Acteur, type ResultatRole, aLeRole } from '@/features/auth/roles';
import { redirect } from '@/i18n/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * Contrôle de rôle côté serveur (tâche 3.1, règle n° 4).
 *
 * Les rôles ne sont **jamais** lus depuis la session : Better Auth la signe,
 * mais elle est émise à la connexion et survivrait à un retrait de rôle ou à un
 * blocage. Ils sont relus en base à chaque appel, `isBlocked` compris.
 */

/**
 * Vérifie la session et les rôles sans rien interrompre.
 *
 * À utiliser dans les Server Actions et les routes API, qui doivent répondre un
 * résultat typé plutôt que lever. La raison du refus sert au journal, pas à la
 * réponse : on ne dit pas au client *pourquoi* c'est non.
 */
export async function verifierRole(rolesAutorises: readonly Role[]): Promise<ResultatRole> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { autorise: false, raison: 'anonyme' };

  const acteur = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, roles: true, isBlocked: true },
  });
  if (!acteur) return { autorise: false, raison: 'anonyme' };
  if (acteur.isBlocked) return { autorise: false, raison: 'bloque' };
  if (!aLeRole(acteur.roles, rolesAutorises)) return { autorise: false, raison: 'interdit' };

  return { autorise: true, acteur: { id: acteur.id, roles: acteur.roles } };
}

/**
 * Même contrôle, pour une page ou un layout : coupe le rendu.
 *
 * Anonyme → page de connexion. Rôle insuffisant ou compte bloqué → 404, pas
 * 403 : le dashboard ne confirme pas son existence à un client qui tâtonne.
 */
export async function requireRole(
  rolesAutorises: readonly Role[],
  locale: string,
): Promise<Acteur> {
  const resultat = await verifierRole(rolesAutorises);
  if (resultat.autorise) return resultat.acteur;
  if (resultat.raison === 'anonyme') redirect({ href: '/connexion', locale });
  notFound();
}
