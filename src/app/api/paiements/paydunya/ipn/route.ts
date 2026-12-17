import { verifierEtAppliquerFacturePayDunya } from '@/features/paiement/confirmation-paydunya';
import { verifierHashPayDunya } from '@/features/paiement/paydunya';

type EvenementPayDunya = { hash?: unknown; token?: unknown; orderId?: unknown };

export async function POST(request: Request) {
  const corps = await request.text();
  if (corps.length > 64_000) return new Response('Payload too large', { status: 413 });
  const evenement = lireEvenement(corps, request.headers.get('content-type'));
  if (!evenement || !verifierHashPayDunya(evenement.hash)) {
    return new Response('Invalid payment notification', { status: 401 });
  }
  if (typeof evenement.token !== 'string')
    return new Response('Missing invoice token', { status: 400 });

  const resultat = await verifierEtAppliquerFacturePayDunya(
    evenement.token,
    typeof evenement.orderId === 'string' ? evenement.orderId : undefined,
  );
  if (resultat === 'paye' || resultat === 'en_attente' || resultat === 'annule') {
    return Response.json({ ok: true });
  }
  if (resultat === 'indisponible' || resultat === 'introuvable') {
    return new Response('Payment verification unavailable', { status: 503 });
  }
  return new Response('Payment details mismatch', { status: 400 });
}

function lireEvenement(corps: string, contentType: string | null): EvenementPayDunya | null {
  if (contentType?.includes('application/json')) {
    try {
      const objet: unknown = JSON.parse(corps);
      if (typeof objet !== 'object' || objet === null) return null;
      const racine = objet as { data?: unknown; hash?: unknown };
      const data: Record<string, unknown> =
        typeof racine.data === 'object' && racine.data !== null
          ? (racine.data as Record<string, unknown>)
          : (objet as Record<string, unknown>);
      const facture =
        typeof data.invoice === 'object' && data.invoice !== null
          ? (data.invoice as Record<string, unknown>)
          : {};
      const custom =
        typeof data.custom_data === 'object' && data.custom_data !== null
          ? (data.custom_data as Record<string, unknown>)
          : {};
      return {
        hash: data.hash ?? racine.hash,
        token: facture.token ?? data.token,
        orderId: custom.order_id,
      };
    } catch {
      return null;
    }
  }

  const form = new URLSearchParams(corps);
  const dataString = form.get('data');
  if (dataString) {
    try {
      const data: unknown = JSON.parse(dataString);
      if (typeof data === 'object' && data !== null) {
        const bloc = data as {
          hash?: unknown;
          token?: unknown;
          invoice?: { token?: unknown };
          custom_data?: { order_id?: unknown };
        };
        return {
          hash: bloc.hash,
          token: bloc.invoice?.token ?? bloc.token,
          orderId: bloc.custom_data?.order_id,
        };
      }
    } catch {
      // L'autre forme du callback utilise des clés imbriquées data[...].
    }
  }
  return {
    hash: form.get('data[hash]') ?? form.get('hash'),
    token:
      form.get('data[invoice][token]') ??
      form.get('invoice[token]') ??
      form.get('data[token]') ??
      form.get('token'),
    orderId: form.get('data[custom_data][order_id]') ?? form.get('custom_data[order_id]'),
  };
}
