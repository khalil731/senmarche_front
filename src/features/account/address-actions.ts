'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';

import { adresseSchema } from '@/features/account/adresse';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** La page compte vit sous `/[locale]`, donc son chemin de cache aussi. */
const CHEMIN_COMPTE = '/[locale]/compte';

async function utilisateurConnecte() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const user = await prisma.user.findFirst({
    where: { id: session.user.id, isBlocked: false },
    select: { id: true },
  });
  return user?.id ?? null;
}

export async function enregistrerAdresse(input: unknown) {
  const userId = await utilisateurConnecte();
  if (!userId) return { success: false as const, reason: 'unauthorized' as const };

  const parsed = adresseSchema.safeParse(input);
  if (!parsed.success) return { success: false as const, reason: 'invalid' as const };
  const data = parsed.data;

  const [region, count, existing] = await Promise.all([
    prisma.region.findUnique({ where: { id: data.regionId }, select: { id: true } }),
    prisma.address.count({ where: { userId } }),
    data.id
      ? prisma.address.findFirst({
          where: { id: data.id, userId },
          select: { id: true, isDefault: true, _count: { select: { orders: true } } },
        })
      : null,
  ]);
  if (!region || (data.id && !existing))
    return { success: false as const, reason: 'invalid' as const };
  if (existing && existing._count.orders > 0)
    return { success: false as const, reason: 'in-use' as const };

  if (data.zoneId) {
    const zone = await prisma.deliveryZone.findFirst({
      where: { id: data.zoneId, regionId: data.regionId, active: true },
      select: { id: true },
    });
    if (!zone) return { success: false as const, reason: 'invalid' as const };
  }

  const isDefault = data.isDefault || count === 0;
  await prisma.$transaction(async (tx) => {
    if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    const fields = {
      label: data.label,
      regionId: data.regionId,
      zoneId: data.zoneId,
      district: data.district,
      landmark: data.landmark || null,
      lat: data.lat,
      lng: data.lng,
      isDefault,
    };
    if (data.id) await tx.address.update({ where: { id: data.id }, data: fields });
    else await tx.address.create({ data: { ...fields, userId } });
    if (!isDefault && existing?.isDefault) {
      const replacement = await tx.address.findFirst({
        where: { userId, ...(data.id ? { id: { not: data.id } } : {}) },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      if (replacement)
        await tx.address.update({ where: { id: replacement.id }, data: { isDefault: true } });
      else if (data.id)
        await tx.address.update({ where: { id: data.id }, data: { isDefault: true } });
    }
  });
  revalidatePath(CHEMIN_COMPTE, 'page');
  return { success: true as const };
}

export async function definirAdresseParDefaut(addressId: string) {
  const userId = await utilisateurConnecte();
  if (!userId) return { success: false as const };
  const owned = await prisma.address.findFirst({
    where: { id: addressId, userId },
    select: { id: true },
  });
  if (!owned) return { success: false as const };
  await prisma.$transaction([
    prisma.address.updateMany({ where: { userId }, data: { isDefault: false } }),
    prisma.address.update({ where: { id: owned.id }, data: { isDefault: true } }),
  ]);
  revalidatePath(CHEMIN_COMPTE, 'page');
  return { success: true as const };
}

export async function supprimerAdresse(addressId: string) {
  const userId = await utilisateurConnecte();
  if (!userId) return { success: false as const };
  const owned = await prisma.address.findFirst({
    where: { id: addressId, userId },
    select: { id: true, isDefault: true, _count: { select: { orders: true } } },
  });
  if (!owned) return { success: false as const };
  if (owned._count.orders > 0) return { success: false as const };

  await prisma.$transaction(async (tx) => {
    await tx.address.delete({ where: { id: owned.id } });
    if (owned.isDefault) {
      const replacement = await tx.address.findFirst({
        where: { userId },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      if (replacement)
        await tx.address.update({ where: { id: replacement.id }, data: { isDefault: true } });
    }
  });
  revalidatePath(CHEMIN_COMPTE, 'page');
  return { success: true as const };
}
