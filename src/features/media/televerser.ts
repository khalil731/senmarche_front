'use client';

import { COTE_MAX_PIXELS, TAILLE_MAX_OCTETS, typeImageAccepte } from '@/features/media/image';

/**
 * Réduction d'une photo dans le navigateur, puis envoi (tâches 3.4 et 3.5).
 *
 * Pourquoi réduire ici plutôt que sur le serveur : une photo de téléphone pèse
 * 4 à 8 Mo. Sur une connexion mobile à Dakar, l'envoyer telle quelle prend une
 * minute et coûte des données à la commanditaire. Réduite à 1600 px, elle tombe
 * à quelques centaines de kilo-octets, et l'écran du client n'y verra rien.
 *
 * La réduction n'est pas une sécurité : le serveur revérifie le type et la
 * taille. C'est un confort, et il tourne entièrement hors ligne — aucune
 * bibliothèque, juste un `canvas`.
 */

export type ResultatEnvoi = { ok: true; url: string } | { ok: false; raison: string };

/**
 * Contexte de l'envoi.
 *
 * Sans options, c'est une photo de catalogue envoyée depuis le dashboard. Avec
 * `usage: 'reclamation'`, c'est un client qui joint une photo à la réclamation
 * d'une de ses commandes (tâche 3.21) : le numéro de commande part avec le
 * fichier, parce que c'est lui — et non un rôle — qui ouvre le droit d'envoi.
 * Le serveur le revérifie de toute façon ; ce n'est pas le navigateur qui
 * décide de la portée de l'image.
 */
export type OptionsEnvoi = { usage: 'reclamation'; orderId: string };

export async function televerserImage(
  fichier: File,
  options?: OptionsEnvoi,
): Promise<ResultatEnvoi> {
  if (!fichier.type.startsWith('image/')) return { ok: false, raison: 'format' };

  let aEnvoyer: Blob = fichier;
  try {
    aEnvoyer = await reduire(fichier);
  } catch {
    // Format exotique que le navigateur ne sait pas décoder (un HEIC d'iPhone,
    // par exemple) : on tente l'envoi tel quel, le serveur tranchera.
    aEnvoyer = fichier;
  }

  if (aEnvoyer.size > TAILLE_MAX_OCTETS) return { ok: false, raison: 'trop-lourde' };
  if (!typeImageAccepte(aEnvoyer.type)) return { ok: false, raison: 'format' };

  const corps = new FormData();
  corps.append('fichier', aEnvoyer, nomFichier(fichier, aEnvoyer.type));
  if (options) {
    corps.append('usage', options.usage);
    corps.append('orderId', options.orderId);
  }

  const reponse = await fetch('/api/media', { method: 'POST', body: corps });
  if (!reponse.ok) {
    const erreur = await reponse.json().catch(() => ({ error: 'erreur' }));
    return { ok: false, raison: String(erreur.error ?? 'erreur') };
  }
  const donnees = (await reponse.json()) as { url?: string };
  if (!donnees.url) return { ok: false, raison: 'erreur' };
  return { ok: true, url: donnees.url };
}

/** Redimensionne au plus grand côté autorisé, en gardant les proportions. */
async function reduire(fichier: File): Promise<Blob> {
  const image = await chargerImage(fichier);
  const facteur = Math.min(1, COTE_MAX_PIXELS / Math.max(image.width, image.height));
  const largeur = Math.max(1, Math.round(image.width * facteur));
  const hauteur = Math.max(1, Math.round(image.height * facteur));

  const toile = document.createElement('canvas');
  toile.width = largeur;
  toile.height = hauteur;
  const contexte = toile.getContext('2d');
  if (!contexte) throw new Error('canvas indisponible');
  contexte.drawImage(image, 0, 0, largeur, hauteur);
  if ('close' in image && typeof image.close === 'function') image.close();

  const blob = await new Promise<Blob | null>((resoudre) =>
    toile.toBlob(resoudre, 'image/jpeg', 0.82),
  );
  if (!blob) throw new Error('réduction impossible');
  return blob;
}

async function chargerImage(fichier: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') return createImageBitmap(fichier);
  const url = URL.createObjectURL(fichier);
  try {
    return await new Promise<HTMLImageElement>((resoudre, rejeter) => {
      const element = new Image();
      element.onload = () => resoudre(element);
      element.onerror = () => rejeter(new Error('image illisible'));
      element.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

function nomFichier(origine: File, type: string): string {
  const extension = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
  const base = origine.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'photo';
  return `${base}.${extension}`;
}
