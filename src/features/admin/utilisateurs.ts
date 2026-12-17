import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/** Lecture des comptes pour la supervision (tâche 3.6). */

export const UTILISATEURS_PAR_PAGE = 25;
export const PAGES_UTILISATEURS_MAX = 40;

export async function listerUtilisateurs(options: {
  recherche?: string;
  role?: string;
  bloques?: boolean;
  page?: number;
}) {
  await io();

  const page = Math.min(Math.max(1, Math.trunc(options.page ?? 1) || 1), PAGES_UTILISATEURS_MAX);
  const recherche = options.recherche?.trim().slice(0, 40);

  const where = {
    ...(options.role ? { roles: { has: options.role as 'CLIENT' } } : {}),
    ...(options.bloques ? { isBlocked: true } : {}),
    ...(recherche
      ? {
          OR: [
            { phone: { contains: recherche } },
            { firstName: { contains: recherche, mode: 'insensitive' as const } },
            { lastName: { contains: recherche, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [utilisateurs, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        phoneVerified: true,
        roles: true,
        isBlocked: true,
        createdAt: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * UTILISATEURS_PAR_PAGE,
      take: UTILISATEURS_PAR_PAGE,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    utilisateurs,
    total,
    page,
    pages: Math.min(
      Math.max(1, Math.ceil(total / UTILISATEURS_PAR_PAGE)),
      PAGES_UTILISATEURS_MAX,
    ),
  };
}
