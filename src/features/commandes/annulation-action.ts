'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import { annulationClientPossible } from '@/features/commandes/annulation';
import { executerRemboursement } from '@/features/paiement/remboursement-service';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

const schema = z.object({ numero: z.string().trim().min(3).max(32) });

export type ReponseAnnulation =
  | { success: true; etat: 'rembourse' | 'en-cours' }
  | { success: false; reason: 'invalid' | 'anonyme' | 'introuvable' | 'hors-delai' | 'prestataire' };

/**
 * « J'annule ma commande » (tâche 3.19).
 *
 * Trois conditions, vérifiées côté serveur et dans cet ordre : la commande
 * appartient bien à la personne connectée, elle est encore `PAYEE`, et les dix
 * minutes ne sont pas écoulées. Le délai est recalculé ici à partir de l'heure
 * de paiement en base : l'horloge du téléphone ne décide de rien.
 *
 * L'annulation **rembourse vraiment** (tâche 3.22) avant de changer le statut.
 * Si le prestataire refuse, la commande reste payée : on ne dit jamais à un
 * client que son argent revient sans l'avoir envoyé.
 */
export async function annulerMaCommande(input: unknown): Promise<ReponseAnnulation> {
  const saisie = schema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, reason: 'anonyme' };

  const commande = await prisma.order.findFirst({
    where: { number: saisie.data.numero, customerId: session.user.id },
    select: {
      id: true,
      status: true,
      payments: {
        where: { status: 'SUCCES' },
        select: { verifiedAt: true },
        orderBy: { verifiedAt: 'desc' },
        take: 1,
      },
    },
  });
  if (!commande) return { success: false, reason: 'introuvable' };

  const payeeLe = commande.payments[0]?.verifiedAt ?? null;
  if (!annulationClientPossible(commande.status, payeeLe)) {
    return { success: false, reason: 'hors-delai' };
  }

  const resultat = await executerRemboursement({
    orderId: commande.id,
    // L'auteur est le client : c'est lui qui a décidé, et l'historique doit le
    // dire. Le contrôle de propriété ci-dessus tient lieu d'autorisation.
    acteurId: session.user.id,
    motif: 'Annulation par le client dans les 10 minutes.',
  });
  if (!resultat.ok) return { success: false, reason: 'prestataire' };

  revalidatePath('/[locale]/commande/[number]', 'page');
  revalidatePath('/[locale]/commande/[number]/suivi', 'page');
  revalidatePath('/[locale]/compte', 'page');
  return {
    success: true,
    etat: resultat.etat === 'en-cours' ? 'en-cours' : 'rembourse',
  };
}
