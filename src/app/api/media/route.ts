import { headers } from 'next/headers';
import { NextResponse } from 'next/server';

import { ROLES_CATALOGUE } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { accesReclamation } from '@/features/commandes/reclamation-serveur';
import {
  ENVOIS_RECLAMATION_MAX_PAR_JOUR,
  TAILLE_MAX_OCTETS,
  typeImageAccepte,
  urlMedia,
} from '@/features/media/image';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * Envoi d'une photo (tâches 3.4, 3.5 et 3.21).
 *
 * Deux appelants, deux droits, deux portées :
 *
 *  - le **dashboard** envoie des photos de catalogue. Réservé aux comptes qui
 *    tiennent le catalogue ; l'image est `PUBLIC` ;
 *  - un **client** joint des photos à une réclamation. Il n'a aucun rôle : ce
 *    qui l'autorise, c'est sa commande — livrée, à lui, dans la fenêtre de
 *    trente minutes, sans réclamation déjà ouverte. L'image est `RECLAMATION`
 *    et ne sera servie qu'à lui et au dashboard.
 *
 * Dans les deux cas, deux vérifications que le navigateur ne peut pas faire à
 * notre place :
 *
 *  - le type est relu **dans les octets**, pas seulement dans l'en-tête que le
 *    client annonce : on reconnaît JPEG, PNG et WebP à leur signature. Un
 *    fichier qui se déclare `image/png` sans en être un est refusé ;
 *  - la taille est mesurée après lecture, pas crue sur parole.
 */
export async function POST(request: Request) {
  let formulaire: FormData;
  try {
    formulaire = await request.formData();
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }

  const autorisation = await autoriser(formulaire);
  if (!autorisation.ok) {
    return NextResponse.json({ error: autorisation.erreur }, { status: autorisation.statut });
  }

  const fichier = formulaire.get('fichier');
  if (!(fichier instanceof File)) {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
  }
  if (fichier.size > TAILLE_MAX_OCTETS) {
    return NextResponse.json({ error: 'trop-lourde' }, { status: 413 });
  }

  const octets = Buffer.from(await fichier.arrayBuffer());
  if (octets.byteLength === 0 || octets.byteLength > TAILLE_MAX_OCTETS) {
    return NextResponse.json({ error: 'trop-lourde' }, { status: 413 });
  }

  const type = typeReel(octets);
  if (!type || !typeImageAccepte(type)) {
    return NextResponse.json({ error: 'format' }, { status: 415 });
  }

  const alt = formulaire.get('alt');
  const media = await prisma.mediaAsset.create({
    data: {
      mimeType: type,
      bytes: octets,
      byteSize: octets.byteLength,
      scope: autorisation.scope,
      alt: typeof alt === 'string' && alt.trim() ? alt.trim().slice(0, 160) : null,
      createdById: autorisation.auteurId,
    },
    select: { id: true },
  });

  return NextResponse.json({ url: urlMedia(media.id) }, { status: 201 });
}

type Autorisation =
  | { ok: true; scope: 'PUBLIC' | 'RECLAMATION'; auteurId: string }
  | { ok: false; erreur: string; statut: number };

/** Qui envoie, et à quel titre. */
async function autoriser(formulaire: FormData): Promise<Autorisation> {
  if (formulaire.get('usage') !== 'reclamation') {
    const role = await verifierRole(ROLES_CATALOGUE,'media');
    if (!role.autorise) return { ok: false, erreur: 'forbidden', statut: 403 };
    return { ok: true, scope: 'PUBLIC', auteurId: role.acteur.id };
  }

  const orderId = formulaire.get('orderId');
  if (typeof orderId !== 'string' || !orderId || orderId.length > 64) {
    return { ok: false, erreur: 'invalid', statut: 400 };
  }

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, erreur: 'non-connecte', statut: 401 };

  const acces = await accesReclamation(session.user.id, orderId);
  if (!acces.ouvert) {
    // `introuvable` et `deja` répondent 403 : la commande n'est pas la sienne,
    // ou elle a déjà sa réclamation. Le client n'a pas à savoir laquelle.
    return {
      ok: false,
      erreur: acces.raison === 'delai' ? 'delai' : 'forbidden',
      statut: 403,
    };
  }

  // Plafond quotidien : la fenêtre de trente minutes ne suffit pas à elle
  // seule à empêcher d'y verser des centaines d'images.
  const envoyeesAujourdhui = await prisma.mediaAsset.count({
    where: {
      createdById: session.user.id,
      scope: 'RECLAMATION',
      createdAt: { gte: new Date(Date.now() - 24 * 3_600_000) },
    },
  });
  if (envoyeesAujourdhui >= ENVOIS_RECLAMATION_MAX_PAR_JOUR) {
    return { ok: false, erreur: 'trop-de-photos', statut: 429 };
  }

  return { ok: true, scope: 'RECLAMATION', auteurId: session.user.id };
}

/** Type réel d'après la signature du fichier, ou `null` si on ne reconnaît pas. */
function typeReel(octets: Buffer): string | null {
  if (octets.length < 12) return null;
  if (octets[0] === 0xff && octets[1] === 0xd8 && octets[2] === 0xff) return 'image/jpeg';
  if (
    octets[0] === 0x89 &&
    octets[1] === 0x50 &&
    octets[2] === 0x4e &&
    octets[3] === 0x47 &&
    octets[4] === 0x0d &&
    octets[5] === 0x0a &&
    octets[6] === 0x1a &&
    octets[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (octets.toString('ascii', 0, 4) === 'RIFF' && octets.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}
