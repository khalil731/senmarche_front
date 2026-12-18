'use server';

import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import { niveauPour } from '@/features/fidelite/bareme';
import { ROLES_ADMIN } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { prisma } from '@/lib/prisma';

const schema = z.object({
  userId: z.string().min(1).max(64),
  points: z.number().int().min(1).max(10_000),
  motif: z.string().trim().min(3).max(200),
});

export type ReponseCadeau = { success: true } | { success: false; reason: string };

/**
 * Offre des points à un client (tâche 3.8, « cadeau »).
 *
 * Plafonné à 10 000 points par geste et tracé au journal avec son motif : un
 * cadeau sans motif écrit est indistinguable d'une fraude interne. Le niveau
 * est recalculé comme à la livraison, sur douze mois glissants.
 */
export async function offrirPoints(input: unknown): Promise<ReponseCadeau> {
  const saisie = schema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_ADMIN, 'cadeau');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const client = await prisma.user.findUnique({
    where: { id: saisie.data.userId },
    select: { id: true },
  });
  if (!client) return { success: false, reason: 'introuvable' };

  await prisma.$transaction(async (tx) => {
    const compte = await tx.loyaltyAccount.upsert({
      where: { userId: client.id },
      create: { userId: client.id },
      update: {},
      select: { id: true },
    });
    await tx.loyaltyTransaction.create({
      data: { accountId: compte.id, points: saisie.data.points, reason: 'CADEAU_ADMIN' },
    });

    const fenetre = new Date();
    fenetre.setUTCMonth(fenetre.getUTCMonth() - 12);
    const sur12Mois = await tx.loyaltyTransaction.aggregate({
      where: { accountId: compte.id, points: { gt: 0 }, createdAt: { gte: fenetre } },
      _sum: { points: true },
    });
    const points12m = sur12Mois._sum.points ?? 0;

    await tx.loyaltyAccount.update({
      where: { id: compte.id },
      data: {
        balance: { increment: saisie.data.points },
        points12m,
        tier: niveauPour(points12m),
      },
    });
    await tx.auditLog.create({
      data: {
        userId: role.acteur.id,
        action: 'POINTS_OFFERTS',
        entity: 'User',
        entityId: client.id,
        diff: { points: saisie.data.points, motif: saisie.data.motif },
      },
    });
  });

  revalidatePath('/[locale]/admin/fidelite', 'page');
  return { success: true };
}

import { schemaRegles } from './regles';
export async function modifierBareme(_: string, form: FormData) {
  const role = await verifierRole(ROLES_ADMIN, 'bareme');
  if (!role.autorise) return 'Accès refusé';
  const choix = schemaRegles.safeParse(Object.fromEntries(form));
  if (!choix.success) return 'Vérifiez les valeurs du barème.';
  const key = 'fidelite:regles',
    value = choix.data;
  await prisma.$transaction([
    prisma.setting.upsert({ where: { key }, create: { key, value }, update: { value } }),
    prisma.auditLog.create({
      data: { action: 'BAREME_MODIFIE', userId: role.acteur.id, entity: 'Fidélité', diff: value },
    }),
  ]);
  revalidatePath('/[locale]/admin/fidelite', 'page');
  return 'Barème enregistré';
}
