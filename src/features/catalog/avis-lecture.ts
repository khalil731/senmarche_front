/**
 * Droit d'écrire un avis, vu du serveur (tâche 1.5).
 *
 * Séparé de `avis-action.ts` : un fichier `'use server'` n'exporte que des
 * actions, et la fiche produit a besoin de *lire* cet état pendant son rendu.
 * Séparé aussi de `avis.ts`, qui est importé par le formulaire : Prisma n'a
 * rien à faire dans le paquet envoyé au navigateur.
 */
import { io } from 'next/cache';
import { headers } from 'next/headers';

import { etatDepotAvis, type EtatDepotAvis } from '@/features/catalog/avis';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export type MonAvis = { rating: number; comment: string | null } | null;

export type EtatAvisProduit = { etat: EtatDepotAvis; monAvis: MonAvis };

/**
 * L'avis est réservé à qui a reçu le produit : on cherche une ligne de commande
 * `LIVREE` portant ce produit, pour ce compte. Une commande payée mais pas
 * encore livrée ne donne pas le droit d'écrire — on juge ce qu'on a reçu.
 */
export async function chargerEtatAvisProduit(productId: string): Promise<EtatAvisProduit> {
  await io();

  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session) return { etat: 'anonyme', monAvis: null };

    const [ligneLivree, monAvis] = await Promise.all([
      prisma.orderItem.findFirst({
        where: {
          productId,
          removedAt: null,
          order: { customerId: session.user.id, status: 'LIVREE' },
        },
        select: { id: true },
      }),
      prisma.review.findUnique({
        where: { userId_productId: { userId: session.user.id, productId } },
        select: { rating: true, comment: true },
      }),
    ]);

    return {
      etat: etatDepotAvis({
        connecte: true,
        aRecuLeProduit: Boolean(ligneLivree),
        aDejaDepose: Boolean(monAvis),
      }),
      monAvis: monAvis ?? null,
    };
  } catch (erreur) {
    // Une fiche produit reste utile sans son formulaire d'avis : on retombe sur
    // l'état « visiteur » plutôt que de faire échouer la page entière.
    console.error('[avis] état du dépôt indisponible', erreur);
    return { etat: 'anonyme', monAvis: null };
  }
}
