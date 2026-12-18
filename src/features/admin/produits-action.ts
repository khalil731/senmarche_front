'use server';

import { revalidatePath } from 'next/cache';

import { ROLES_ADMIN, ROLES_CATALOGUE } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { filtrerSelonDroits, produitSchema, publicationPossible } from '@/features/admin/produit';
import { prisma } from '@/lib/prisma';

export type ReponseProduit = { success: true; id: string } | { success: false; reason: string };

/**
 * Crée ou met à jour une fiche produit (tâche 3.4).
 *
 * Le rôle décide de ce qui est écrit, pas le formulaire : un `AGENT` saisit la
 * fiche et le prix d'achat, le prix public et la publication restent au
 * gestionnaire (règle n° 13). Le slug est unique : un conflit est renvoyé tel
 * quel plutôt que « corrigé » en douce, car il sert d'URL publique.
 */
export async function enregistrerProduit(input: unknown): Promise<ReponseProduit> {
  const saisie = produitSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(
    ROLES_CATALOGUE,
    saisie.data.id ? 'modifierProduit' : 'creerProduit',
  );
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const existant = saisie.data.id
    ? await prisma.product.findUnique({
        where: { id: saisie.data.id },
        select: { id: true, price: true, status: true },
      })
    : null;
  if (saisie.data.id && !existant) return { success: false, reason: 'introuvable' };

  const donnees = filtrerSelonDroits(saisie.data, role.acteur.roles, existant ?? undefined);
  if (role.acteur.permissions?.includes('prix')) donnees.price = saisie.data.price;
  if (role.acteur.permissions?.includes('publier')) donnees.status = saisie.data.status;
  const restreint = role.acteur.permissions && !role.acteur.permissions.includes('publier');
  if (!publicationPossible(donnees.status, donnees.price)) {
    return { success: false, reason: 'prix-manquant' };
  }

  const champs = {
    name: donnees.name,
    nameWo: donnees.nameWo || null,
    slug: donnees.slug,
    description: donnees.description || null,
    universe: donnees.universe,
    categoryId: donnees.categoryId,
    partnerId: donnees.partnerId || null,
    price: donnees.price,
    costPrice: donnees.costPrice ?? null,
    compareAt: donnees.compareAt ?? null,
    saleUnit: donnees.saleUnit,
    unitWeightG: donnees.unitWeightG ?? null,
    stock:
      role.acteur.permissions && !role.acteur.permissions.includes('stock')
        ? existant
          ? undefined
          : 0
        : donnees.stock,
    isLocal: donnees.isLocal,
    isFeatured: donnees.isFeatured,
    isActive: restreint && existant ? undefined : donnees.isActive,
    status: donnees.status,
    seasonMonths: donnees.seasonMonths,
    images:
      role.acteur.permissions && !role.acteur.permissions.includes('media')
        ? undefined
        : donnees.images,
    genderTarget: donnees.genderTarget ?? null,
  };

  try {
    const produit = existant
      ? await prisma.product.update({
          where: { id: existant.id },
          data: { ...champs, reviewedById: role.acteur.id, reviewedAt: new Date() },
          select: { id: true },
        })
      : await prisma.product.create({
          data: { ...champs, submittedById: role.acteur.id, submittedAt: new Date() },
          select: { id: true },
        });

    await prisma.auditLog.create({
      data: {
        userId: role.acteur.id,
        action: existant ? 'PRODUIT_MODIFIE' : 'PRODUIT_CREE',
        entity: 'Product',
        entityId: produit.id,
        diff: { slug: champs.slug, price: champs.price, status: champs.status },
      },
    });

    revalidatePath('/[locale]/admin/produits', 'page');
    revalidatePath('/[locale]/produit/[slug]', 'page');
    return { success: true, id: produit.id };
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : '';
    if (message.includes('Unique constraint')) return { success: false, reason: 'slug-pris' };
    console.error('[produits] enregistrement impossible', erreur);
    return { success: false, reason: 'erreur' };
  }
}

/**
 * Publie ou dépublie une fiche d'un seul geste (tâche 3.4).
 *
 * Réservé à la gestion : c'est la mise en ligne, pas une correction de saisie.
 */
export async function basculerPublicationProduit(input: unknown): Promise<ReponseProduit> {
  const id = typeof input === 'object' && input !== null ? (input as { id?: unknown }).id : null;
  if (typeof id !== 'string' || id.length > 64) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_ADMIN, 'publier');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const produit = await prisma.product.findUnique({
    where: { id },
    select: { status: true, price: true },
  });
  if (!produit) return { success: false, reason: 'introuvable' };

  const cible = produit.status === 'PUBLIE' ? 'ARCHIVE' : 'PUBLIE';
  if (!publicationPossible(cible, produit.price)) {
    return { success: false, reason: 'prix-manquant' };
  }

  await prisma.product.update({
    where: { id },
    data: { status: cible, reviewedById: role.acteur.id, reviewedAt: new Date() },
  });
  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'PRODUIT_PUBLICATION',
      entity: 'Product',
      entityId: id,
      diff: { de: produit.status, vers: cible },
    },
  });

  revalidatePath('/[locale]/admin/produits', 'page');
  revalidatePath('/[locale]/produit/[slug]', 'page');
  return { success: true, id };
}

/** Corrige un stock constaté au marché, sans rouvrir toute la fiche. */
export async function ajusterStock(input: unknown): Promise<ReponseProduit> {
  const donnees = input as { id?: unknown; stock?: unknown };
  if (typeof donnees.id !== 'string' || donnees.id.length > 64) {
    return { success: false, reason: 'invalid' };
  }
  if (
    typeof donnees.stock !== 'number' ||
    !Number.isInteger(donnees.stock) ||
    donnees.stock < 0 ||
    donnees.stock > 1_000_000
  ) {
    return { success: false, reason: 'invalid' };
  }

  const role = await verifierRole(ROLES_CATALOGUE, 'stock');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const produit = await prisma.product.update({
    where: { id: donnees.id },
    data: { stock: donnees.stock },
    select: { id: true },
  });
  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'STOCK_AJUSTE',
      entity: 'Product',
      entityId: produit.id,
      diff: { stock: donnees.stock },
    },
  });

  revalidatePath('/[locale]/admin/produits', 'page');
  return { success: true, id: produit.id };
}
