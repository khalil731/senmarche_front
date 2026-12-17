import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/** Réclamations à traiter (tâche 3.21, côté dashboard). */

export const RECLAMATIONS_PAR_PAGE = 25;

export async function listerReclamations(ouvertes = true) {
  await io();
  return prisma.claim.findMany({
    where: ouvertes ? { status: { in: ['DEPOSEE', 'EN_EXAMEN'] } } : {},
    select: {
      id: true,
      kind: true,
      comment: true,
      photos: true,
      status: true,
      resolution: true,
      createdAt: true,
      decidedAt: true,
      order: { select: { id: true, number: true, total: true } },
      user: { select: { firstName: true, phone: true } },
    },
    orderBy: { createdAt: 'asc' },
    take: RECLAMATIONS_PAR_PAGE,
  });
}
