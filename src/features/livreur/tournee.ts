import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/**
 * Tournée d'un livreur (tâche 3.10).
 *
 * Un livreur ne voit **que** ses commandes : le filtre `courierId` est posé
 * côté serveur, jamais passé par le client. Il voit ce qu'il faut pour livrer —
 * adresse, repère, téléphone du client — et rien de plus : ni marge, ni
 * fournisseur, ni historique de paiement.
 */

export const STATUTS_TOURNEE = ['EN_PREPARATION', 'EN_LIVRAISON'] as const;

export async function chargerTournee(courierId: string) {
  await io();

  const debutDuJour = new Date();
  debutDuJour.setUTCHours(0, 0, 0, 0);

  const [aLivrer, livreesDuJour] = await Promise.all([
    prisma.order.findMany({
      where: { courierId, status: { in: [...STATUTS_TOURNEE] } },
      select: {
        id: true,
        number: true,
        status: true,
        slot: true,
        createdAt: true,
        customer: { select: { firstName: true, phone: true } },
        address: {
          select: {
            label: true,
            district: true,
            landmark: true,
            lat: true,
            lng: true,
            region: { select: { name: true } },
          },
        },
        items: { select: { id: true, name: true, quantity: true } },
      },
      orderBy: [{ status: 'desc' }, { createdAt: 'asc' }],
      take: 50,
    }),
    prisma.order.count({
      where: { courierId, status: 'LIVREE', updatedAt: { gte: debutDuJour } },
    }),
  ]);

  return { aLivrer, livreesDuJour };
}
