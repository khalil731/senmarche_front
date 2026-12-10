/**
 * Ce qu'une carte produit a le droit de connaître.
 *
 * La même liste blanche sert à l'accueil (tâche 1.2) et aux grilles de
 * catalogue (tâche 1.3) : une vignette est une vignette, et la définir deux
 * fois serait se garantir qu'un champ sensible finisse par passer d'un côté
 * sans l'autre.
 */
import type { Prisma } from '@/generated/prisma/client';

/**
 * Champs d'un produit envoyés au navigateur pour une vignette.
 *
 * `select` explicite et non `omit` : au prochain champ ajouté au modèle, le
 * défaut doit être de **ne pas** le publier. `costPrice`, `partnerId` et les
 * champs de modération n'ont rien à faire sur une carte produit.
 */
export const CHAMPS_VIGNETTE_PRODUIT = {
  id: true,
  slug: true,
  name: true,
  nameWo: true,
  price: true,
  compareAt: true,
  saleUnit: true,
  isLocal: true,
  seasonMonths: true,
  // Audio wolof du nom, pour le bouton 🔊 de la carte (tâche 1.4). C'est une
  // URL de fichier public : rien de sensible, contrairement aux champs de
  // modération ou au prix de cession.
  audioWo: true,
  partner: {
    select: {
      slug: true,
      type: true,
      name: true,
      market: true,
    },
  },
} as const satisfies Prisma.ProductSelect;

export type ProduitVignette = Prisma.ProductGetPayload<{
  select: typeof CHAMPS_VIGNETTE_PRODUIT;
}>;
