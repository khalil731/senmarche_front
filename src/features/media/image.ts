import { z } from 'zod';

/**
 * Règles des images du catalogue (tâches 3.4 et 3.5).
 *
 * Module pur, partagé par le navigateur et par la route d'envoi : le composant
 * refuse exactement ce que le serveur refuserait (règle n° 11).
 */

/** Formats acceptés. Pas de SVG : un SVG est un document exécutable. */
export const TYPES_IMAGE = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Après réduction dans le navigateur, une photo tient largement dans 2 Mo. */
export const TAILLE_MAX_OCTETS = 2 * 1024 * 1024;

/** Côté le plus long après réduction. Assez pour une fiche produit plein écran. */
export const COTE_MAX_PIXELS = 1600;

/** Nombre d'images par fiche produit. */
export const IMAGES_MAX_PAR_PRODUIT = 6;

export function typeImageAccepte(type: string): boolean {
  return (TYPES_IMAGE as readonly string[]).includes(type);
}

/**
 * Adresse publique d'une image stockée.
 *
 * Une seule fonction écrit cette forme, pour qu'un changement d'hébergeur se
 * fasse ici et nulle part ailleurs.
 */
export function urlMedia(id: string): string {
  return `/api/media/${id}`;
}

const MEDIA = /^\/api\/media\/[a-z0-9]{6,40}$/i;

/**
 * Une image de fiche est soit une de nos images, soit une adresse https.
 *
 * L'adresse https reste acceptée : des fiches ont été saisies ainsi avant que
 * l'envoi de photos existe, et les casser ne rendrait service à personne.
 */
export const imageProduitSchema = z
  .string()
  .trim()
  .max(500)
  .refine((valeur) => MEDIA.test(valeur) || /^https:\/\/.+/i.test(valeur), {
    message: 'image-invalide',
  });

export function estImageStockee(url: string): boolean {
  return MEDIA.test(url);
}
