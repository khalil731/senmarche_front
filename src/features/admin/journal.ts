import { dateValide } from './periode';
import { io } from 'next/cache';

import { prisma } from '@/lib/prisma';

/**
 * Journal d'activité (tâche 3.11).
 *
 * Lecture seule, et c'est volontaire : un journal qu'on peut modifier ne prouve
 * rien. Les lignes viennent d'`AuditLog`, écrit par les actions elles-mêmes.
 */

export const LIGNES_JOURNAL_PAR_PAGE = 50;

export async function listerJournal(options: {
  action?: string;
  debut?: string;
  fin?: string;
  q?: string;
  role?: string;
  page?: number;
}) {
  await io();
  const page = Math.min(Math.max(1, Math.trunc(options.page ?? 1) || 1), 20);
  const action = options.action?.trim().slice(0, 40);

  const debut = dateValide(options.debut ?? '');
  const fin = dateValide(options.fin ?? '');
  const q = options.q?.trim().slice(0, 80);
  const roles = [
    'CLIENT',
    'ADMIN',
    'AGENT',
    'LIVREUR',
    'SUPER_ADMIN',
    'GESTIONNAIRE',
    'VENDEUR',
  ] as const;
  const role = roles.find((r) => r === options.role);
  const where = {
    action: action || undefined,
    createdAt: { gte: debut, lt: fin ? new Date(+fin + 86400000) : undefined },
    user: {
      roles: role ? { has: role } : undefined,
      ...(q
        ? {
            OR: ['firstName', 'lastName', 'name', 'phone'].map((k) => ({
              [k]: { contains: q, mode: 'insensitive' },
            })),
          }
        : {}),
    },
  };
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
        user: { select: { firstName: true, lastName: true, name: true, roles: true, phone: true } },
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

  const ids = lignes.flatMap((l) => (l.entityId ? [l.entityId] : []));
  const [produits, plats, comptes, commandes, codes] = await Promise.all([
    prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }),
    prisma.dish.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }),
    prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } }),
    prisma.order.findMany({ where: { id: { in: ids } }, select: { id: true, number: true } }),
    prisma.promoCode.findMany({ where: { id: { in: ids } }, select: { id: true, code: true } }),
  ]);
  const noms = new Map(
    [
      ...produits,
      ...plats,
      ...comptes,
      ...commandes.map((c) => ({ id: c.id, name: c.number })),
      ...codes.map((c) => ({ id: c.id, name: c.code })),
    ].map((o) => [o.id, o.name]),
  );
  return {
    roles,
    noms,
    lignes,
    total,
    page,
    pages: Math.min(Math.max(1, Math.ceil(total / LIGNES_JOURNAL_PAR_PAGE)), 20),
    actions: actions.map((ligne) => ligne.action),
  };
}
