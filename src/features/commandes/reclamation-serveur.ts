import { reclamationPossible } from '@/features/commandes/reclamation';
import { prisma } from '@/lib/prisma';

/**
 * Droit de réclamer sur une commande (tâche 3.21), relu en base.
 *
 * Deux chemins en ont besoin et doivent répondre la même chose : la route
 * d'envoi d'une photo (`POST /api/media`) et le dépôt de la réclamation
 * lui-même. S'ils divergeaient, on obtiendrait le pire des deux mondes — des
 * photos acceptées pour une réclamation refusée, ou l'inverse. D'où une seule
 * fonction, et une seule requête.
 *
 * Tout est revérifié ici : la propriété de la commande, le blocage du compte,
 * le statut `LIVREE`, la fenêtre de trente minutes comptée depuis
 * l'horodatage de la livraison, et l'absence d'une réclamation déjà ouverte.
 */

export type AccesReclamation =
  | { ouvert: true; orderId: string }
  | { ouvert: false; raison: 'introuvable' | 'delai' | 'deja' };

export async function accesReclamation(
  userId: string,
  orderId: string,
): Promise<AccesReclamation> {
  const commande = await prisma.order.findFirst({
    // `customer: { isBlocked: false }` dans la même requête : un compte bloqué
    // ne dépose rien, et cela ne coûte pas un aller-retour de plus.
    where: { id: orderId, customerId: userId, customer: { isBlocked: false } },
    select: {
      id: true,
      status: true,
      statusHistory: {
        where: { status: 'LIVREE' },
        select: { createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      claims: {
        where: { status: { in: ['DEPOSEE', 'EN_EXAMEN'] } },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!commande) return { ouvert: false, raison: 'introuvable' };
  if (commande.claims.length) return { ouvert: false, raison: 'deja' };

  const livreeLe = commande.statusHistory[0]?.createdAt ?? null;
  if (!reclamationPossible(commande.status, livreeLe)) return { ouvert: false, raison: 'delai' };

  return { ouvert: true, orderId: commande.id };
}
