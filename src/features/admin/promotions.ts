import { io } from 'next/cache';

import { z } from 'zod';

import { prisma } from '@/lib/prisma';

/** Codes promo et ventes flash (tâche 3.9). */

export const promoSchema = z
  .object({
    id: z.string().max(64).optional(),
    code: z
      .string()
      .trim()
      .min(3)
      .max(32)
      .regex(/^[A-Z0-9-]+$/, 'code-invalide'),
    percentOff: z.number().int().min(1).max(90).nullable(),
    amountOff: z.number().int().min(100).max(1_000_000).nullable(),
    minOrder: z.number().int().min(0).max(10_000_000),
    maxUses: z.number().int().min(1).max(1_000_000).nullable(),
    tierOnly: z.enum(['BRONZE', 'ARGENT', 'OR', 'DIAMANT']).nullable(),
    userId: z.string().max(64).nullable(),
    startsAt: z.string().min(10).max(40),
    endsAt: z.string().min(10).max(40),
    active: z.boolean(),
    productIds: z.array(z.string().min(1).max(100)).max(500).optional(),
  })
  // Un code doit réduire quelque chose, et d'une seule façon : un pourcentage
  // *et* un montant fixe sur le même code, personne ne sait l'expliquer au
  // client qui compare son ticket.
  .refine((valeur) => (valeur.percentOff === null) !== (valeur.amountOff === null), {
    message: 'reduction-unique',
  })
  .refine((valeur) => new Date(valeur.startsAt) < new Date(valeur.endsAt), {
    message: 'dates-incoherentes',
  });

export type SaisiePromo = z.output<typeof promoSchema>;

export async function listerPromotions() {
  await io();
  const [codes, ventesFlash, produits] = await Promise.all([
    prisma.promoCode.findMany({
      select: {
        id: true,
        code: true,
        percentOff: true,
        amountOff: true,
        minOrder: true,
        maxUses: true,
        usedCount: true,
        tierOnly: true,
        userId: true,
        startsAt: true,
        endsAt: true,
        active: true,
        _count: { select: { orders: true } },
      },
      orderBy: { endsAt: 'desc' },
      take: 100,
    }),
    prisma.flashSale.findMany({
      select: {
        id: true,
        title: true,
        startsAt: true,
        endsAt: true,
        items: { select: { productId: true, salePrice: true } },
        _count: { select: { items: true } },
      },
      orderBy: { startsAt: 'desc' },
      take: 20,
    }),
    prisma.product.findMany({
      select: { id: true, name: true, price: true },
      orderBy: { name: 'asc' },
    }),
  ]);
  const selections = await prisma.setting.findMany({
    where: { key: { in: codes.map((c) => 'promo:' + c.id) } },
  });
  return {
    codes: codes.map((c) => ({
      ...c,
      ids: (selections.find((s) => s.key === 'promo:' + c.id)?.value ?? []) as string[],
    })),
    ventesFlash,
    produits,
  };
}
