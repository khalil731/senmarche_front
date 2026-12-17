import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/**
 * Journal d'activité (tâche 3.11).
 *
 * Lecture seule, et c'est volontaire : un journal qu'on peut modifier ne prouve
 * rien. Les lignes viennent d'`AuditLog`, écrit par les actions elles-mêmes.
 */

export const LIGNES_JOURNAL_PAR_PAGE = 50;

export async function listerJournal(options: { action?: string; page?: number }) {
  await io();
  const page = Math.min(Math.max(1, Math.trunc(options.page ?? 1) || 1), 20);
  const action = options.action?.trim().slice(0, 40);

  const where = action ? { action } : {};
  const [lignes, total, actions] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      select: {
        id: true,
        action: true,
        entity: true,
        entityId: true,
        diff: true,
        createdAt: true,
        user: { select: { firstName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * LIGNES_JOURNAL_PAR_PAGE,
      take: LIGNES_JOURNAL_PAR_PAGE,
    }),
    prisma.auditLog.count({ where }),
    prisma.auditLog.findMany({
      distinct: ['action'],
      select: { action: true },
      orderBy: { action: 'asc' },
      take: 50,
    }),
  ]);

  return {
    lignes,
    total,
    page,
    pages: Math.min(Math.max(1, Math.ceil(total / LIGNES_JOURNAL_PAR_PAGE)), 20),
    actions: actions.map((ligne) => ligne.action),
  };
}
