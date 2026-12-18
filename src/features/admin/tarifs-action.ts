'use server';
import { revalidatePath } from 'next/cache';
import { ROLES_ADMIN } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { prisma } from '@/lib/prisma';
import { tarifs } from './tarifs';

export async function modifierTarifs(input: unknown) {
  const parsed = tarifs.safeParse(input);
  const role = await verifierRole(
    ROLES_ADMIN,
    parsed.success && parsed.data.type === 'lot' ? 'prix' : 'flash',
  );
  if (!role.autorise || !parsed.success) return false;
  const v = parsed.data;
  const userId = role.acteur.id;
  try {
    await prisma.$transaction(
      async (tx) => {
        const ids = v.lignes.map((l) => l.id);
        const produits = await tx.product.findMany({
          where: { id: { in: ids } },
          select: { id: true, price: true, costPrice: true },
        });
        for (const l of v.lignes) {
          const p = produits.find((p) => p.id === l.id);
          if (!p || l.prix < (p.costPrice ?? 0) || (v.type === 'flash' && l.prix >= p.price))
            throw Error('prix');
        }
        if (v.type === 'lot') {
          for (const l of v.lignes) {
            await tx.product.update({
              where: {
                id: l.id,
                price: l.ancien,
                flashSales: {
                  none: { salePrice: { gte: l.prix }, flashSale: { endsAt: { gt: new Date() } } },
                },
              },
              data: { price: l.prix },
            });
            await tx.auditLog.create({
              data: { userId, action: 'PRIX_MODIFIE', entity: 'Product', entityId: l.id, diff: l },
            });
          }
        } else {
          const conflit = await tx.flashSale.findFirst({
            where: {
              id: v.id ? { not: v.id } : undefined,
              startsAt: { lt: v.fin },
              endsAt: { gt: v.debut },
              items: { some: { productId: { in: ids } } },
            },
          });
          if (conflit) throw Error('chevauchement');
          const data = { title: v.titre, startsAt: v.debut, endsAt: v.fin };
          const create = v.lignes.map((l) => ({ productId: l.id, salePrice: l.prix }));
          const vente = v.id
            ? await tx.flashSale.update({
                where: { id: v.id },
                data: { ...data, items: { deleteMany: {}, create } },
              })
            : await tx.flashSale.create({ data: { ...data, items: { create } } });
          await tx.auditLog.create({
            data: {
              userId,
              action: v.id ? 'FLASH_MODIFIEE' : 'FLASH_CREEE',
              entity: 'FlashSale',
              entityId: vente.id,
              diff: { title: v.titre, create },
            },
          });
        }
      },
      { isolationLevel: 'Serializable' },
    );
  } catch {
    return false;
  }
  revalidatePath('/[locale]', 'layout');
  return true;
}
