import { prisma } from '@/lib/prisma';

/**
 * Sert une image du catalogue.
 *
 * Publique, et c'est voulu : une photo de produit est faite pour être vue. Le
 * contenu d'un identifiant ne change jamais — une nouvelle photo est un
 * nouveau `MediaAsset` — donc le cache peut être `immutable` et très long.
 */
export async function GET(_request: Request, { params }: RouteContext<'/api/media/[id]'>) {
  const { id } = await params;
  if (!/^[a-z0-9]{6,40}$/i.test(id)) return new Response('Not found', { status: 404 });

  const media = await prisma.mediaAsset.findUnique({
    where: { id },
    select: { bytes: true, mimeType: true, byteSize: true },
  });
  if (!media) return new Response('Not found', { status: 404 });

  return new Response(new Uint8Array(media.bytes), {
    headers: {
      'Content-Type': media.mimeType,
      'Content-Length': String(media.byteSize),
      'Cache-Control': 'public, max-age=31536000, immutable',
      // Une image ne doit jamais être interprétée comme autre chose.
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}
