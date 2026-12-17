/**
 * Prise de contact d'un vendeur qui veut fournir Sen Marché (tâche 1.11).
 *
 * Ce n'est **pas** l'auto-inscription complète du § 4 bis (tâche 3.15, suspendue
 * avec le modèle de dépôt-vente) : pas d'OTP, pas de contrat horodaté, pas de
 * dépôt de produits. Depuis les décisions du 16 décembre, Sen Marché **achète**
 * les produits ; ce formulaire ne fait donc qu'une chose : enregistrer une
 * demande de contact qu'un agent instruira, avec le strict nécessaire pour
 * rappeler la personne.
 *
 * Rien n'est promis au vendeur ici : ni délai de réponse, ni marge, ni contrat
 * — aucune de ces règles n'est arrêtée (règle n° 14 de CLAUDE.md).
 */
import { z } from 'zod';

import { telephoneSenegalSchema } from '@/features/auth/phone';
import { slugifier } from '@/lib/slug';

export const TYPES_PARTENAIRE = ['VENDEUSE_MARCHE', 'GIE', 'PRODUCTEUR', 'BOUTIQUE'] as const;
export type TypePartenaire = (typeof TYPES_PARTENAIRE)[number];

export const LONGUEUR_MAX_MESSAGE = 500;

export const demandePartenaireSchema = z.object({
  type: z.enum(TYPES_PARTENAIRE),
  /** Nom de la vendeuse, du GIE ou de la boutique. */
  nom: z.string().trim().min(2).max(80),
  telephone: telephoneSenegalSchema,
  /** Marché, quartier ou siège — facultatif, souvent dit au téléphone. */
  lieu: z.string().trim().max(80).optional(),
  /** Ce que la personne vend, dans ses mots. */
  message: z.string().trim().max(LONGUEUR_MAX_MESSAGE).optional(),
  /** Case à cocher : accepte d'être rappelé·e. Sans elle, rien n'est enregistré. */
  consentement: z.literal(true),
});

export type DemandePartenaire = z.output<typeof demandePartenaireSchema>;

/**
 * Identifiant d'URL d'un dossier partenaire.
 *
 * S'appuie sur `slugifier()` : « Awa Ndiaye & Sœurs » → `awa-ndiaye-soeurs`.
 * Le repli `partenaire` évite une chaîne vide quand le nom n'a aucun caractère
 * latin, car `Partner.slug` est unique en base.
 */
export function slugPartenaire(nom: string): string {
  return slugifier(nom, 'partenaire');
}
