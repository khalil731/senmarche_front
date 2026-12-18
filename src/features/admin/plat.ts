import { z } from 'zod';

import { imageProduitSchema } from '@/features/media/image';

/**
 * Règles de la fiche plat (tâche 3.5).
 *
 * Un plat est la porte d'entrée de « Je cuisine… » : ses ingrédients sont des
 * produits du catalogue, avec une quantité **par personne**. Cette quantité est
 * un décimal assumé (150 g de riz par personne) — ce n'est pas de l'argent, la
 * règle n° 1 ne s'y applique pas.
 */

export const NIVEAUX_BUDGET = ['economique', 'moyen'] as const;
export const UNITES_INGREDIENT = ['g', 'ml', 'piece'] as const;
export const INGREDIENTS_MAX = 30;

export const ingredientSchema = z.object({
  productId: z.string().min(1).max(64),
  qtyPerPerson: z.number().positive().max(100_000),
  unit: z.enum(UNITES_INGREDIENT),
  substituteSlugs: z
    .array(
      z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .max(120),
    )
    .max(10)
    .optional(),
  optional: z.boolean(),
});

export const platSchema = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(2).max(120),
  audioWo: z.union([z.url({protocol:/^https$/}).max(2048),z.string().regex(/^audio\/wo\/[a-z0-9-]+\.mp3$/)])
    .optional(),
  nameWo: z.string().trim().max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug-invalide'),
  description: z.string().trim().max(2000).optional(),
  prepMinutes: z.number().int().min(1).max(600),
  budgetLevel: z.enum(NIVEAUX_BUDGET),
  // Photo du plat : envoyée depuis le dashboard, ou adresse https saisie à la
  // main. La chaîne vide vaut « pas de photo ».
  image: z.union([z.literal(''), imageProduitSchema]).optional(),
  tags: z.array(z.string().trim().min(1).max(30)).max(10),
  isActive: z.boolean(),
  /** Au moins un ingrédient : sans cela, « Je cuisine… » ne remplit aucun panier. */
  ingredients: z.array(ingredientSchema).min(1).max(INGREDIENTS_MAX),
});

export type SaisiePlat = z.output<typeof platSchema>;

/** Un même produit ne peut pas figurer deux fois dans la liste. */
export function ingredientsSansDoublon(ingredients: { productId: string }[]): boolean {
  const vus = new Set(ingredients.map((ingredient) => ingredient.productId));
  return vus.size === ingredients.length;
}
