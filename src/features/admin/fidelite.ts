import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/**
 * Classement des clients fidèles et campagnes (tâche 3.8).
 *
 * Le classement sert à récompenser, pas à exposer : il ne sort pas du
 * dashboard, et il n'affiche que ce qu'un gestionnaire doit voir pour décider
 * d'un geste commercial.
 */

export const CLIENTS_FIDELES_PAR_PAGE = 25;

export async function classementFidelite(page = 1) {
  await io();
  const courante = Math.min(Math.max(1, Math.trunc(page) || 1), 20);

  const [comptes, total] = await Promise.all([
    prisma.loyaltyAccount.findMany({
      select: {
        id: true,
        balance: true,
        points12m: true,
        tier: true,
        user: {
          select: {
            id: true,
            firstName: true,
            phone: true,
            isBlocked: true,
            _count: { select: { orders: true } },
          },
        },
      },
      orderBy: [{ points12m: 'desc' }, { balance: 'desc' }],
      skip: (courante - 1) * CLIENTS_FIDELES_PAR_PAGE,
      take: CLIENTS_FIDELES_PAR_PAGE,
    }),
    prisma.loyaltyAccount.count(),
  ]);

  return {
    comptes,
    total,
    page: courante,
    pages: Math.min(Math.max(1, Math.ceil(total / CLIENTS_FIDELES_PAR_PAGE)), 20),
  };
}
