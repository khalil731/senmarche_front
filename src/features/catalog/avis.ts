/**
 * Avis produit — règles partagées front/back (tâche 1.5, règle n° 11).
 *
 * Un avis n'est pas un commentaire libre sur un site ouvert : il n'est accepté
 * que d'une personne à qui ce produit a réellement été livré. La vérification
 * d'achat vit côté serveur (`avis-lecture.ts`), mais la forme de la saisie est
 * décrite ici une seule fois, pour que le formulaire refuse ce que l'action
 * refuserait de toute façon.
 */
import { z } from 'zod';

export const NOTE_MIN = 1;
export const NOTE_MAX = 5;
export const LONGUEUR_MAX_COMMENTAIRE = 500;

export const avisSchema = z.object({
  productId: z.string().min(1).max(40),
  rating: z.number().int().min(NOTE_MIN).max(NOTE_MAX),
  /** Facultatif : la note seule est un avis valable pour qui écrit peu. */
  comment: z.string().trim().max(LONGUEUR_MAX_COMMENTAIRE).optional(),
});

export type SaisieAvis = z.output<typeof avisSchema>;

/** Commentaire prêt pour la base : `null` plutôt qu'une chaîne vide. */
export function commentaireNettoye(comment: string | undefined): string | null {
  const texte = comment?.trim() ?? '';
  return texte ? texte.slice(0, LONGUEUR_MAX_COMMENTAIRE) : null;
}

export type EtatDepotAvis =
  /** Visiteur : on ne montre rien, pas même une invitation à se connecter. */
  | 'anonyme'
  /** Connecté, mais ce produit ne lui a jamais été livré. */
  | 'non-achete'
  /** Peut déposer un premier avis. */
  | 'ouvert'
  /** A déjà déposé : le formulaire reprend sa note et la remplace. */
  | 'modifiable';

/**
 * Qui a le droit d'écrire, déduit de faits déjà vérifiés côté serveur.
 *
 * Séparé de la requête pour que la règle elle-même soit testable sans base :
 * c'est la seule porte d'entrée de l'avis, donc elle doit être lisible.
 */
export function etatDepotAvis(faits: {
  connecte: boolean;
  aRecuLeProduit: boolean;
  aDejaDepose: boolean;
}): EtatDepotAvis {
  if (!faits.connecte) return 'anonyme';
  if (faits.aDejaDepose) return 'modifiable';
  if (!faits.aRecuLeProduit) return 'non-achete';
  return 'ouvert';
}

/** Un avis peut-il être enregistré dans cet état ? */
export function depotAutorise(etat: EtatDepotAvis): boolean {
  return etat === 'ouvert' || etat === 'modifiable';
}

/**
 * Moyenne affichée à partir des notes retenues.
 *
 * Arrondie au dixième : `ratingAvg` est un `Float` d'affichage, pas de l'argent
 * (règle n° 1 : seuls les montants sont des entiers). Zéro avis → 0, pour que la
 * fiche montre « Pas encore noté » plutôt qu'un `NaN`.
 */
export function moyenneNotes(notes: readonly number[]): number {
  if (notes.length === 0) return 0;
  const somme = notes.reduce((total, note) => total + note, 0);
  return Math.round((somme / notes.length) * 10) / 10;
}
