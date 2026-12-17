import { timingSafeEqual } from 'node:crypto';

import { reprendreRemboursementsEnAttente } from '@/features/paiement/remboursement-callback';

export const maxDuration = 60;

/** Relit les déboursements sans réponse finale (tâche 3.22). */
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
    const resultat = await reprendreRemboursementsEnAttente();
    return Response.json({ ok: true, ...resultat });
  } catch {
    return new Response('Could not reconcile refunds', { status: 500 });
  }
}
