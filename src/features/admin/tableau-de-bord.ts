import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/**
 * Chiffres du tableau de bord (tâche 3.2, partie sans graphiques).
 *
 * Les courbes Recharts attendent l'installation de la dépendance (voir
 * `docs/03_SPRINTS.md`) ; les nombres, eux, ne l'attendent pas. Tous les
 * montants sont des entiers FCFA (règle n° 1) et aucun n'est calculé en
 * JavaScript sur des listes chargées : c'est la base qui agrège.
 *
 * Le Sénégal vit à l'heure UTC : « aujourd'hui » commence donc à minuit UTC,
 * sans conversion de fuseau à faire.
 */

/** Une commande encaissée, quel que soit son avancement de livraison. */
export const STATUTS_ENCAISSES = [
  'PAYEE',
  'EN_PREPARATION',
  'EN_LIVRAISON',
  'LIVREE',
] as const;

export type ChiffresTableauDeBord = {
  commandesDuJour: number;
  caDuJour: number;
  panierMoyenDuJour: number;
  caTrenteJours: number;
  aPreparer: number;
  enLivraison: number;
  livreesDuJour: number;
  rembourseesTrenteJours: number;
  rupturesPubliees: number;
  clientsDuJour: number;
};

function minuitUtc(decalageJours = 0) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - decalageJours);
  return date;
}

export async function chargerChiffresTableauDeBord(): Promise<ChiffresTableauDeBord> {
  await io();

  const debutDuJour = minuitUtc();
  const debutTrenteJours = minuitUtc(29);
  const encaissees = { in: [...STATUTS_ENCAISSES] };

  const [jour, trenteJours, aPreparer, enLivraison, livreesDuJour, remboursees, ruptures, clients] =
    await Promise.all([
      prisma.order.aggregate({
        where: { status: encaissees, createdAt: { gte: debutDuJour } },
        _count: { _all: true },
        _sum: { total: true },
      }),
      prisma.order.aggregate({
        where: { status: encaissees, createdAt: { gte: debutTrenteJours } },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { status: 'PAYEE' } }),
      prisma.order.count({ where: { status: 'EN_LIVRAISON' } }),
      prisma.order.count({ where: { status: 'LIVREE', updatedAt: { gte: debutDuJour } } }),
      prisma.order.count({
        where: { status: 'REMBOURSEE', updatedAt: { gte: debutTrenteJours } },
      }),
      prisma.product.count({ where: { status: 'PUBLIE', stock: { lte: 0 } } }),
      prisma.order.findMany({
        where: { status: encaissees, createdAt: { gte: debutDuJour } },
        select: { customerId: true },
        distinct: ['customerId'],
      }),
    ]);

  const commandesDuJour = jour._count._all;
  const caDuJour = jour._sum.total ?? 0;

  return {
    commandesDuJour,
    caDuJour,
    // Division entière : un panier moyen s'affiche en FCFA, pas en centimes.
    panierMoyenDuJour: commandesDuJour > 0 ? Math.round(caDuJour / commandesDuJour) : 0,
    caTrenteJours: trenteJours._sum.total ?? 0,
    aPreparer,
    enLivraison,
    livreesDuJour,
    rembourseesTrenteJours: remboursees,
    rupturesPubliees: ruptures,
    clientsDuJour: clients.length,
  };
}
