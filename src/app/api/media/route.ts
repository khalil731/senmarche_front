import { NextResponse } from 'next/server';

import { ROLES_CATALOGUE } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import {
  TAILLE_MAX_OCTETS,
  typeImageAccepte,
  urlMedia,
} from '@/features/media/image';
import { prisma } from '@/lib/prisma';

/**
 * Envoi d'une photo depuis le dashboard (tâches 3.4 et 3.5).
 *
 * Réservé aux comptes qui tiennent le catalogue. Deux vérifications que le
 * navigateur ne peut pas faire à notre place :
 *
 *  - le type est relu **dans les octets**, pas seulement dans l'en-tête que le
 *    client annonce : on reconnaît JPEG, PNG et WebP à leur signature. Un
 *    fichier qui se déclare `image/png` sans en être un est refusé ;
 *  - la taille est mesurée après lecture, pas crue sur parole.
 */
export async function POST(request: Request) {
  const role = await verifierRole(ROLES_CATALOGUE);
  if (!role.autorise) return NextResponse.json({ error: 'forbidden' }, { status: 403 });

  let formulaire: FormData;
  try {
    formulaire = await request.formData();
  } catch {
    return NextResponse.json({ error: 'invalid' }, { status: 400 });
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
      alt: typeof alt === 'string' && alt.trim() ? alt.trim().slice(0, 160) : null,
      createdById: role.acteur.id,
    },
    select: { id: true },
  });

  return NextResponse.json({ url: urlMedia(media.id) }, { status: 201 });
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
