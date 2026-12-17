import { z } from 'zod';

import {
  PHOTOS_MAX_PAR_RECLAMATION,
  photoReclamationSchema,
} from '@/features/media/image';

/**
 * Règles de la réclamation après livraison (tâche 3.21, décision 3.6).
 *
 * Module pur. La fenêtre est de trente minutes **après la livraison**, pas
 * après la commande : c'est au déballage qu'on voit un article manquant.
 */

export const DELAI_RECLAMATION_MINUTES = 30;

export const MOTIFS_RECLAMATION = ['MANQUANT', 'ABIME', 'NON_CONFORME'] as const;
export type MotifReclamation = (typeof MOTIFS_RECLAMATION)[number];

export const LONGUEUR_MAX_COMMENTAIRE = 500;

export const reclamationSchema = z.object({
  orderId: z.string().min(1).max(64),
  kind: z.enum(MOTIFS_RECLAMATION),
  comment: z.string().trim().min(10).max(LONGUEUR_MAX_COMMENTAIRE),
  // Les photos ont été envoyées avant l'envoi du formulaire et ne sont ici
  // que des adresses `/api/media/<id>` : rien d'extérieur n'est accepté, et
  // l'action revérifie en base que chacune appartient bien à ce client.
  photos: z.array(photoReclamationSchema).max(PHOTOS_MAX_PAR_RECLAMATION).default([]),
});

export function fenetreReclamation(
  livreeLe: Date | null,
  maintenant: Date = new Date(),
): { ouverte: boolean; secondesRestantes: number; fermeA: Date | null } {
  if (!livreeLe) return { ouverte: false, secondesRestantes: 0, fermeA: null };
  const fermeA = new Date(livreeLe.getTime() + DELAI_RECLAMATION_MINUTES * 60_000);
  const restant = Math.ceil((fermeA.getTime() - maintenant.getTime()) / 1000);
  return { ouverte: restant > 0, secondesRestantes: Math.max(0, restant), fermeA };
}

/** Une réclamation ne se dépose que sur une commande livrée, dans la fenêtre. */
export function reclamationPossible(
  statut: string,
  livreeLe: Date | null,
  maintenant: Date = new Date(),
): boolean {
  if (statut !== 'LIVREE') return false;
  return fenetreReclamation(livreeLe, maintenant).ouverte;
}
