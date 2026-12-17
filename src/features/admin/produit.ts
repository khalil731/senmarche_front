import { z } from 'zod';

import { IMAGES_MAX_PAR_PRODUIT, imageProduitSchema } from '@/features/media/image';

import { ROLES_ADMIN, aLeRole } from '@/features/auth/roles';

/**
 * Règles de la fiche produit (tâche 3.4).
 *
 * Pures et partagées : le formulaire refuse exactement ce que l'action
 * refuserait (règle n° 11). Deux points ne se négocient pas :
 *
 *   - **l'argent est entier** (règle n° 1) : `price`, `costPrice`, `compareAt`
 *     en FCFA, jamais de décimale ;
 *   - **le prix public et la publication appartiennent au gestionnaire**
 *     (règle n° 13) : un agent terrain saisit la fiche et le prix d'achat, il
 *     ne fixe ni le prix de vente, ni la mise en ligne.
 */

export const UNIVERS = ['MARCHE', 'BEAUTE'] as const;
export const STATUTS_PRODUIT = [
  'BROUILLON',
  'EN_ATTENTE_VALIDATION',
  'PUBLIE',
  'REFUSE',
  'ARCHIVE',
] as const;

export const IMAGES_MAX = IMAGES_MAX_PAR_PRODUIT;

/**
 * Une image est soit une photo envoyée depuis le dashboard (`/api/media/…`),
 * soit une adresse https saisie à la main. La règle vit dans
 * `features/media/image.ts`, partagée avec la route d'envoi.
 */
const urlImage = imageProduitSchema;

export const produitSchema = z.object({
  id: z.string().max(64).optional(),
  name: z.string().trim().min(2).max(120),
  nameWo: z.string().trim().max(120).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'slug-invalide'),
  description: z.string().trim().max(2000).optional(),
  universe: z.enum(UNIVERS),
  categoryId: z.string().min(1).max(64),
  partnerId: z.string().max(64).optional(),
  price: z.number().int().min(0).max(100_000_000),
  costPrice: z.number().int().min(0).max(100_000_000).optional(),
  compareAt: z.number().int().min(0).max(100_000_000).optional(),
  saleUnit: z.string().trim().min(1).max(24),
  unitWeightG: z.number().int().min(0).max(1_000_000).optional(),
  stock: z.number().int().min(0).max(1_000_000),
  isLocal: z.boolean(),
  isFeatured: z.boolean(),
  isActive: z.boolean(),
  status: z.enum(STATUTS_PRODUIT),
  seasonMonths: z.array(z.number().int().min(1).max(12)).max(12),
  images: z.array(urlImage).max(IMAGES_MAX),
  genderTarget: z.enum(['F', 'M']).optional(),
});

export type SaisieProduit = z.output<typeof produitSchema>;

/** Ce que l'acteur a le droit d'écrire sur une fiche (règle n° 13). */
export function droitsProduit(roles: readonly string[]) {
  const gestion = aLeRole(roles, ROLES_ADMIN);
  return { peutFixerPrix: gestion, peutPublier: gestion };
}

/**
 * Une fiche publiable doit avoir un prix.
 *
 * Garde-fou de dernier recours : une fiche créée par un agent part à 0 FCFA en
 * attendant que le gestionnaire la tarife. Publier à 0 reviendrait à donner la
 * marchandise.
 */
export function publicationPossible(statut: string, price: number): boolean {
  return statut !== 'PUBLIE' || price >= 1;
}

/**
 * Nettoie la saisie selon les droits.
 *
 * Plutôt que de refuser la fiche entière à un agent qui a touché un champ
 * interdit, on retire ces champs : sa saisie terrain n'est pas perdue, et le
 * prix reste celui que le gestionnaire avait fixé.
 */
export function filtrerSelonDroits(
  saisie: SaisieProduit,
  roles: readonly string[],
  existant?: { price: number; status: string },
): SaisieProduit {
  const droits = droitsProduit(roles);
  return {
    ...saisie,
    price: droits.peutFixerPrix ? saisie.price : (existant?.price ?? 0),
    costPrice: saisie.costPrice,
    status: droits.peutPublier
      ? saisie.status
      : ((existant?.status as SaisieProduit['status']) ?? 'EN_ATTENTE_VALIDATION'),
  };
}
