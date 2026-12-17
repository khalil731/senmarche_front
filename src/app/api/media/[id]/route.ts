import { headers } from 'next/headers';

import { ROLES_ADMIN, aLeRole } from '@/features/auth/roles';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * Sert une image.
 *
 * Une photo de catalogue (`PUBLIC`) est servie à qui demande son adresse, et
 * c'est voulu : une photo de produit est faite pour être vue. Le contenu d'un
 * identifiant ne change jamais — une nouvelle photo est un nouveau
 * `MediaAsset` — donc le cache peut être `immutable` et très long.
 *
 * Une photo de réclamation (`RECLAMATION`, tâche 3.21) ne l'est pas : elle
 * n'est servie qu'à la personne qui l'a envoyée et aux comptes qui traitent
 * les réclamations. Les rôles sont relus en base, jamais pris dans la session
 * (règle n° 4), et un refus répond **404** comme le reste du dashboard : on ne
 * confirme pas l'existence d'une image à qui n'a rien à y voir.
 */
export async function GET(_request: Request, { params }: RouteContext<'/api/media/[id]'>) {
  const { id } = await params;
  if (!/^[a-z0-9]{6,40}$/i.test(id)) return new Response('Not found', { status: 404 });

  const media = await prisma.mediaAsset.findUnique({
    where: { id },
    select: { bytes: true, mimeType: true, byteSize: true, scope: true, createdById: true },
  });
  if (!media) return new Response('Not found', { status: 404 });

  const publique = media.scope === 'PUBLIC';
  if (!publique && !(await peutVoir(media.createdById))) {
    return new Response('Not found', { status: 404 });
  }

  return new Response(new Uint8Array(media.bytes), {
    headers: {
      'Content-Type': media.mimeType,
      'Content-Length': String(media.byteSize),
      // Une image restreinte ne se met pas en cache partagé : son droit de
      // lecture dépend de qui demande, pas seulement de l'adresse.
      'Cache-Control': publique
        ? 'public, max-age=31536000, immutable'
        : 'private, no-store, max-age=0',
      // Une image ne doit jamais être interprétée comme autre chose.
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}

/** Son auteur, ou un compte qui traite les réclamations. */
async function peutVoir(auteurId: string | null): Promise<boolean> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return false;

  const lecteur = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, roles: true, isBlocked: true },
  });
  if (!lecteur || lecteur.isBlocked) return false;

  return lecteur.id === auteurId || aLeRole(lecteur.roles, ROLES_ADMIN);
}
