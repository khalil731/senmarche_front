'use server';

import { revalidatePath } from 'next/cache';

import { promoSchema } from '@/features/admin/promotions';
import { ROLES_ADMIN } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { prisma } from '@/lib/prisma';

export type ReponsePromo = { success: true; id: string } | { success: false; reason: string };

/**
 * Crée ou met à jour un code promo (tâche 3.9).
 *
 * Le code est la clé publique de l'opération : unique, en majuscules, sans
 * espace. Les dates arrivent en texte du formulaire et sont converties ici —
 * une date invalide est refusée plutôt que « corrigée ».
 */
export async function enregistrerPromo(input: unknown): Promise<ReponsePromo> {
  const saisie = promoSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_ADMIN, 'codePromo');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const debut = new Date(saisie.data.startsAt);
  const fin = new Date(saisie.data.endsAt);
  if (Number.isNaN(debut.getTime()) || Number.isNaN(fin.getTime())) {
    return { success: false, reason: 'dates-incoherentes' };
  }

  if (saisie.data.userId) {
    const cible = await prisma.user.findUnique({
      where: { id: saisie.data.userId },
      select: { id: true },
    });
    if (!cible) return { success: false, reason: 'client-inconnu' };
  }

  const champs = {
    code: saisie.data.code,
    percentOff: saisie.data.percentOff,
    amountOff: saisie.data.amountOff,
    minOrder: saisie.data.minOrder,
    maxUses: saisie.data.maxUses,
    tierOnly: saisie.data.tierOnly,
    userId: saisie.data.userId,
    startsAt: debut,
    endsAt: fin,
    active: saisie.data.active,
  };

  try {
    const promo = await prisma.$transaction(async (tx) => {
      const ids = [...new Set(saisie.data.productIds ?? [])];
      if (ids.length && (await tx.product.count({ where: { id: { in: ids } } })) !== ids.length)
        throw Error('Produit inconnu');
      const promo = saisie.data.id
        ? await tx.promoCode.update({
            where: { id: saisie.data.id },
            data: champs,
            select: { id: true },
          })
        : await tx.promoCode.create({ data: champs, select: { id: true } });

      if (saisie.data.productIds) {
        const key = 'promo:' + promo.id;
        await tx.setting.upsert({
          where: { key },
          create: { key, value: ids },
          update: { value: ids },
        });
      }
      await tx.auditLog.create({
        data: {
          userId: role.acteur.id,
          action: saisie.data.id ? 'PROMO_MODIFIEE' : 'PROMO_CREEE',
          entity: 'PromoCode',
          entityId: promo.id,
          diff: { code: champs.code, active: champs.active },
        },
      });

      return promo;
    });
    revalidatePath('/[locale]/admin/promotions', 'page');
    return { success: true, id: promo.id };
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : '';
    if (message.includes('Unique constraint')) return { success: false, reason: 'code-pris' };
    console.error('[promotions] enregistrement impossible', erreur);
    return { success: false, reason: 'erreur' };
  }
}

/** Active ou désactive un code sans y toucher autrement. */
export async function basculerPromo(input: unknown): Promise<ReponsePromo> {
  const id = typeof input === 'object' && input !== null ? (input as { id?: unknown }).id : null;
  if (typeof id !== 'string' || id.length > 64) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_ADMIN, 'activerPromo');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const promo = await prisma.promoCode.findUnique({ where: { id }, select: { active: true } });
  if (!promo) return { success: false, reason: 'introuvable' };

  await prisma.promoCode.update({ where: { id }, data: { active: !promo.active } });
  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'PROMO_BASCULEE',
      entity: 'PromoCode',
      entityId: id,
      diff: { active: !promo.active },
    },
  });

  revalidatePath('/[locale]/admin/promotions', 'page');
  return { success: true, id };
}
