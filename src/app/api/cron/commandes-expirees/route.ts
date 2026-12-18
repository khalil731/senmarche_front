import { expirerRemplacements } from '@/features/commandes/expiration-remplacements';
import { timingSafeEqual } from 'node:crypto';

import { expirerCommandesNonPayees } from '@/features/commandes/expiration';

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return new Response('Cron secret is not configured', { status: 503 });
  const authorization = request.headers.get('authorization') ?? '';
  const attendu = Buffer.from(`Bearer ${secret}`);
  const recu = Buffer.from(authorization);
  if (attendu.length !== recu.length || !timingSafeEqual(attendu, recu)) {
    return new Response('Unauthorized', { status: 401 });
  }

  try {
    const resultat = await expirerCommandesNonPayees();
    return Response.json({
      ok: true,
      ...resultat,
      remplacementsExpires: await expirerRemplacements(),
    });
  } catch {
    return new Response('Could not expire pending orders', { status: 500 });
  }
}
