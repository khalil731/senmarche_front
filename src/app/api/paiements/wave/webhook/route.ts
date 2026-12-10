import { verifierEtAppliquerSessionWave, verifierSignatureWave } from '@/features/paiement/wave';

export async function POST(request: Request) {
  const body = await request.text();
  if (body.length > 64_000) return new Response('Payload too large', { status: 413 });
  if (!verifierSignatureWave(request.headers.get('Wave-Signature'), body)) {
    return new Response('Invalid signature', { status: 401 });
  }

  let evenement: unknown;
  try {
    evenement = JSON.parse(body);
  } catch {
    return new Response('Invalid JSON', { status: 400 });
  }
  if (typeof evenement !== 'object' || evenement === null)
    return new Response('Invalid event', { status: 400 });
  const event = evenement as {
    type?: unknown;
    data?: { id?: unknown; client_reference?: unknown };
  };
  if (event.type !== 'checkout.session.completed') return Response.json({ ok: true });
  if (typeof event.data?.id !== 'string')
    return new Response('Missing session id', { status: 400 });

  const resultat = await verifierEtAppliquerSessionWave(
    event.data.id,
    typeof event.data.client_reference === 'string' ? event.data.client_reference : undefined,
  );
  if (resultat === 'paye' || resultat === 'en_attente' || resultat === 'expire')
    return Response.json({ ok: true });
  if (resultat === 'indisponible' || resultat === 'introuvable') {
    return new Response('Payment verification unavailable', { status: 503 });
  }
  return new Response('Payment details mismatch', { status: 400 });
}
