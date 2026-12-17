import { io } from 'next/cache';

import type { OrderStatus } from '@/generated/prisma/client';
import { prisma } from '@/lib/prisma';

/**
 * Lecture des commandes pour le dashboard (tâche 3.3).
 *
 * Tout est borné : la liste est paginée, la recherche porte sur le numéro ou le
 * téléphone, et aucune requête ne ramène les lignes de toutes les commandes.
 * Un dashboard qui rame le jour de l'affluence ne sert à personne.
 */

export const COMMANDES_PAR_PAGE = 25;
export const PAGES_COMMANDES_MAX = 40;

/** Filtres proposés dans l'ordre du travail réel d'une journée. */
export const FILTRES_COMMANDES = [
  'PAYEE',
  'EN_PREPARATION',
  'EN_LIVRAISON',
  'LIVREE',
  'EN_ATTENTE_PAIEMENT',
  'ANNULEE',
  'REMBOURSEE',
] as const;

export type FiltreCommandes = (typeof FILTRES_COMMANDES)[number];

export function estFiltreCommandes(valeur: unknown): valeur is FiltreCommandes {
  return typeof valeur === 'string' && (FILTRES_COMMANDES as readonly string[]).includes(valeur);
}

export async function listerCommandesAdmin(options: {
  statut?: FiltreCommandes;
  recherche?: string;
  page?: number;
}) {
  await io();

  const page = Math.min(
    Math.max(1, Math.trunc(options.page ?? 1) || 1),
    PAGES_COMMANDES_MAX,
  );
  const recherche = options.recherche?.trim().slice(0, 32);

  const where = {
    ...(options.statut ? { status: options.statut as OrderStatus } : {}),
    ...(recherche
      ? {
          OR: [
            { number: { contains: recherche, mode: 'insensitive' as const } },
            { customer: { phone: { contains: recherche } } },
          ],
        }
      : {}),
  };

  const [commandes, total] = await Promise.all([
    prisma.order.findMany({
      where,
      select: {
        id: true,
        number: true,
        status: true,
        total: true,
        createdAt: true,
        slot: true,
        customer: { select: { firstName: true, phone: true } },
        address: { select: { district: true } },
        courier: { select: { id: true, firstName: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * COMMANDES_PAR_PAGE,
      take: COMMANDES_PAR_PAGE,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    commandes,
    total,
    page,
    pages: Math.min(
      Math.max(1, Math.ceil(total / COMMANDES_PAR_PAGE)),
      PAGES_COMMANDES_MAX,
    ),
  };
}

/**
 * Détail d'une commande.
 *
 * Contient des données personnelles (téléphone, adresse, repère) : cette
 * fonction n'est appelée que derrière `requireRole`. Aucune information de
 * fournisseur n'y figure, et la teinte d'un fond de teint n'est lue que parce
 * que le paiement est acquis — le client, lui, l'a déjà vue (règle n° 12).
 */
export async function chargerCommandeAdmin(id: string) {
  await io();

  return prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      number: true,
      status: true,
      subtotal: true,
      deliveryFee: true,
      discount: true,
      pointsUsed: true,
      total: true,
      slot: true,
      deliveryCode: true,
      createdAt: true,
      customer: {
        select: { id: true, firstName: true, lastName: true, phone: true, isBlocked: true },
      },
      address: {
        select: {
          label: true,
          district: true,
          landmark: true,
          region: { select: { name: true } },
        },
      },
      courier: { select: { id: true, firstName: true, phone: true } },
      items: {
        select: {
          id: true,
          name: true,
          quantity: true,
          unitPrice: true,
          unitCostPrice: true,
          removedAt: true,
          shade: { select: { shadeName: true, sku: true } },
          // Proposition de remplacement en attente (3.20) : une seule par ligne.
          replacements: {
            where: { status: 'PROPOSE' },
            select: { id: true, name: true, unitPrice: true, createdAt: true },
            take: 1,
          },
        },
      },
      payments: {
        select: {
          id: true,
          provider: true,
          status: true,
          amount: true,
          providerRef: true,
          verifiedAt: true,
        },
        orderBy: { createdAt: 'asc' },
      },
      refunds: {
        select: {
          id: true,
          status: true,
          amount: true,
          reason: true,
          providerRef: true,
          attempts: true,
          lastError: true,
          createdAt: true,
          completedAt: true,
        },
        orderBy: { createdAt: 'desc' },
      },
      statusHistory: {
        select: { id: true, status: true, note: true, createdAt: true, byUserId: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
}

/** Livreurs disponibles pour l'affectation (tâche 3.3). */
export async function listerLivreurs() {
  await io();
  return prisma.user.findMany({
    where: { roles: { has: 'LIVREUR' }, isBlocked: false },
    select: { id: true, firstName: true, phone: true },
    orderBy: { firstName: 'asc' },
    take: 100,
  });
}
