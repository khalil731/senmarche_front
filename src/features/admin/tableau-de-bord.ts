import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/**
 * Le Sénégal vit à l'heure UTC : « aujourd'hui » commence donc à minuit UTC,
 * sans conversion de fuseau à faire.
 */

/** Une commande encaissée, quel que soit son avancement de livraison. */
export const STATUTS_ENCAISSES = ['PAYEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE'] as const;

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

export async function chargerChiffresTableauDeBord(plage?: {
  gte: Date;
  lt: Date;
}): Promise<ChiffresTableauDeBord> {
  await io();

  const debutDuJour = minuitUtc();
  const debutTrenteJours = minuitUtc(29);
  const encaissees = { in: [...STATUTS_ENCAISSES] };

  const [jour, trenteJours, aPreparer, enLivraison, livreesDuJour, remboursees, ruptures, clients] =
    await Promise.all([
      prisma.order.aggregate({
        where: { status: encaissees, createdAt: plage ?? { gte: debutDuJour } },
        _count: { _all: true },
        _sum: { total: true },
      }),
      prisma.order.aggregate({
        where: { status: encaissees, createdAt: { gte: debutTrenteJours } },
        _sum: { total: true },
      }),
      prisma.order.count({ where: { status: 'PAYEE' } }),
      prisma.order.count({ where: { status: 'EN_LIVRAISON' } }),
      prisma.order.count({ where: { status: 'LIVREE', updatedAt: plage ?? { gte: debutDuJour } } }),
      prisma.order.count({
        where: { status: 'REMBOURSEE', updatedAt: { gte: debutTrenteJours } },
      }),
      prisma.product.count({ where: { status: 'PUBLIE', stock: { lte: 0 } } }),
      prisma.order.findMany({
        where: { status: encaissees, createdAt: plage ?? { gte: debutDuJour } },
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

export async function bilanVentes(plage?: { gte: Date; lt: Date }) {
  await io();
  const debut = plage?.gte ?? minuitUtc(29);
  const fin = plage?.lt ?? new Date();
  const pas = Math.max(1, Math.ceil((+fin - +debut) / 86400000 / 90));
  const nombre = Math.ceil((+fin - +debut) / 86400000 / pas);
  const [ventes, regions, nouveaux, succes] = await Promise.all([
    prisma.$queryRaw<{ jour: Date; region: string; ca: bigint }[]>`
 SELECT date_trunc('day',o."createdAt") AS jour,a."regionId" AS region,sum(o.total) AS ca
 FROM "Order" o JOIN "Address" a ON a.id=o."addressId"
 WHERE o."createdAt">=${debut} AND o."createdAt"<${fin} AND o.status::text=ANY(${[...STATUTS_ENCAISSES]}::text[])
 GROUP BY 1,2`,
    prisma.region.findMany({ select: { id: true, name: true } }),
    prisma.user.count({
      where: { createdAt: plage ?? { gte: minuitUtc() }, roles: { has: 'CLIENT' } },
    }),
    prisma.payment.count({
      where: { status: 'SUCCES', verifiedAt: plage ?? { gte: minuitUtc() } },
    }),
  ]);
  const jours = Array.from({ length: nombre }, (_, i) => ({
    date: new Date(debut.getTime() + i * pas * 86400000),
    ca: 0,
  }));
  const carte = regions.map((r) => ({ ...r, ca: 0 }));
  for (const v of ventes) {
    const jour = jours[Math.floor((v.jour.getTime() - debut.getTime()) / 86400000 / pas)];
    const region = carte.find((r) => r.id === v.region);
    if (jour) jour.ca += Number(v.ca);
    if (region) region.ca += Number(v.ca);
  }
  return { jours, carte: carte.sort((a, b) => b.ca - a.ca), nouveaux, succes };
}
