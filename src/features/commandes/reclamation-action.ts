'use server';

import { headers } from 'next/headers';
import { revalidatePath } from 'next/cache';

import { reclamationSchema } from '@/features/commandes/reclamation';
import { accesReclamation } from '@/features/commandes/reclamation-serveur';
import { estImageStockee } from '@/features/media/image';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export type ReponseReclamation =
  | { success: true; id: string }
  | {
      success: false;
      reason: 'invalid' | 'non-connecte' | 'introuvable' | 'delai' | 'deja' | 'photos';
    };

/**
 * Le client dépose une réclamation (tâche 3.21).
 *
 * La fenêtre est recalculée par `accesReclamation()` à partir de l'horodatage
 * de la **livraison** enregistré dans l'historique de la commande : l'horloge
 * du téléphone n'a jamais le dernier mot. Une seule réclamation ouverte par
 * commande — la suite se règle par téléphone, pas en empilant les formulaires.
 *
 * Les photos ont déjà été envoyées (`POST /api/media`), qui a vérifié le même
 * droit. On revérifie ici qu'elles sont bien à ce client : sans ce contrôle,
 * une adresse `/api/media/<id>` devinée ou recopiée suffirait à joindre à sa
 * réclamation l'image de quelqu'un d'autre.
 */
export async function deposerReclamation(input: unknown): Promise<ReponseReclamation> {
  const saisie = reclamationSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, reason: 'non-connecte' };

  const acces = await accesReclamation(session.user.id, saisie.data.orderId);
  if (!acces.ouvert) return { success: false, reason: acces.raison };

  const photos = saisie.data.photos;
  if (photos.length > 0 && !(await photosDuClient(photos, session.user.id))) {
    return { success: false, reason: 'photos' };
  }

  const reclamation = await prisma.claim.create({
    data: {
      orderId: acces.orderId,
      userId: session.user.id,
      kind: saisie.data.kind,
      comment: saisie.data.comment,
      photos,
    },
    select: { id: true },
  });

  revalidatePath('/[locale]/commande/[number]/suivi', 'page');
  return { success: true, id: reclamation.id };
}

/** Chaque adresse désigne-t-elle une photo de réclamation envoyée par ce compte ? */
async function photosDuClient(urls: string[], userId: string): Promise<boolean> {
  // La forme a déjà été validée par le schéma ; on la revérifie avant de
  // découper une adresse pour en tirer un identifiant.
  if (!urls.every(estImageStockee)) return false;

  const identifiants = [...new Set(urls.map((url) => url.slice(url.lastIndexOf('/') + 1)))];
  // Deux fois la même photo : la liste est refusée plutôt que dédoublonnée en
  // silence, sinon le compte ne tomberait jamais juste plus bas.
  if (identifiants.length !== urls.length) return false;

  const trouvees = await prisma.mediaAsset.count({
    where: { id: { in: identifiants }, scope: 'RECLAMATION', createdById: userId },
  });
  return trouvees === identifiants.length;
}
