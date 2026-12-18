'use server';

import { revalidatePath } from 'next/cache';

import { ingredientsSansDoublon, platSchema } from '@/features/admin/plat';
import { ROLES_CATALOGUE } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { prisma } from '@/lib/prisma';

export type ReponsePlat = { success: true; id: string } | { success: false; reason: string };

/**
 * Crée ou met à jour un plat et ses ingrédients (tâche 3.5).
 *
 * Les ingrédients sont **remplacés** dans la même transaction que le plat : une
 * liste à moitié écrite casserait « Je cuisine… », qui calcule un panier à
 * partir d'elle. Les produits cités sont vérifiés en base — un identifiant
 * venu du formulaire ne suffit pas.
 */
export async function enregistrerPlat(input: unknown): Promise<ReponsePlat> {
  const saisie = platSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };
  if (!ingredientsSansDoublon(saisie.data.ingredients)) {
    return { success: false, reason: 'ingredient-double' };
  }

  const role = await verifierRole(ROLES_CATALOGUE, saisie.data.id ? 'modifierPlat' : 'creerPlat');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const slugs = [...new Set(saisie.data.ingredients.flatMap((i) => i.substituteSlugs ?? []))];
  if (
    slugs.length &&
    (await prisma.product.count({ where: { slug: { in: slugs }, universe: 'MARCHE' } })) !==
      slugs.length
  )
    return { success: false, reason: 'produit-inconnu' };
  const identifiants = saisie.data.ingredients.map((ingredient) => ingredient.productId);
  const existants = await prisma.product.count({
    where: { id: { in: identifiants }, universe: 'MARCHE' },
  });
  if (existants !== identifiants.length) return { success: false, reason: 'produit-inconnu' };

  const champs = {
    name: saisie.data.name,
    nameWo: saisie.data.nameWo || null,
    slug: saisie.data.slug,
    description: saisie.data.description || null,
    prepMinutes: saisie.data.prepMinutes,
    budgetLevel: saisie.data.budgetLevel,
    audioWo: saisie.data.audioWo || null,
    image:
      role.acteur.permissions && !role.acteur.permissions.includes('media')
        ? undefined
        : saisie.data.image || null,
    tags: saisie.data.tags,
    isActive: saisie.data.isActive,
  };

  try {
    const id = await prisma.$transaction(async (tx) => {
      const plat = saisie.data.id
        ? await tx.dish.update({
            where: { id: saisie.data.id },
            data: champs,
            select: { id: true },
          })
        : await tx.dish.create({ data: champs, select: { id: true } });

      await tx.dishIngredient.deleteMany({ where: { dishId: plat.id } });
      await tx.dishIngredient.createMany({
        data: saisie.data.ingredients.map((ingredient) => ({
          dishId: plat.id,
          productId: ingredient.productId,
          qtyPerPerson: ingredient.qtyPerPerson,
          unit: ingredient.unit,
          substituteSlugs: ingredient.substituteSlugs ?? [],
          optional: ingredient.optional,
        })),
      });
      return plat.id;
    });

    await prisma.auditLog.create({
      data: {
        userId: role.acteur.id,
        action: saisie.data.id ? 'PLAT_MODIFIE' : 'PLAT_CREE',
        entity: 'Dish',
        entityId: id,
        diff: { slug: champs.slug, ingredients: saisie.data.ingredients.length },
      },
    });

    revalidatePath('/[locale]/admin/plats', 'page');
    revalidatePath('/[locale]/je-cuisine', 'page');
    revalidatePath('/[locale]/je-cuisine/[slug]', 'page');
    return { success: true, id };
  } catch (erreur) {
    const message = erreur instanceof Error ? erreur.message : '';
    if (message.includes('Unique constraint')) return { success: false, reason: 'slug-pris' };
    console.error('[plats] enregistrement impossible', erreur);
    return { success: false, reason: 'erreur' };
  }
}
