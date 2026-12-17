'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';

import { reclamationPossible, reclamationSchema } from '@/features/commandes/reclamation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export type ReponseReclamation =
  | { success: true; id: string }
  | { success: false; reason: 'invalid' | 'non-connecte' | 'introuvable' | 'delai' | 'deja' };

/**
 * Le client dépose une réclamation (tâche 3.21).
 *
 * La fenêtre est recalculée ici à partir de l'horodatage de la **livraison**
 * enregistré dans l'historique de la commande : l'horloge du téléphone n'a
 * jamais le dernier mot. Une seule réclamation ouverte par commande — la suite
 * se règle par téléphone, pas en empilant les formulaires.
 */
export async function deposerReclamation(input: unknown): Promise<ReponseReclamation> {
  const saisie = reclamationSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, reason: 'non-connecte' };

  const commande = await prisma.order.findFirst({
    where: { id: saisie.data.orderId, customerId: session.user.id },
    select: {
      id: true,
      status: true,
      statusHistory: {
        where: { status: 'LIVREE' },
        select: { createdAt: true },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
      claims: { where: { status: { in: ['DEPOSEE', 'EN_EXAMEN'] } }, select: { id: true }, take: 1 },
    },
  });
  if (!commande) return { success: false, reason: 'introuvable' };
  if (commande.claims.length) return { success: false, reason: 'deja' };

  const livreeLe = commande.statusHistory[0]?.createdAt ?? null;
  if (!reclamationPossible(commande.status, livreeLe)) return { success: false, reason: 'delai' };

  const reclamation = await prisma.claim.create({
    data: {
      orderId: commande.id,
      userId: session.user.id,
      kind: saisie.data.kind,
      comment: saisie.data.comment,
      photos: saisie.data.photos,
    },
    select: { id: true },
  });

  revalidatePath('/[locale]/commande/[number]/suivi', 'page');
  return { success: true, id: reclamation.id };
}
