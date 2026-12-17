import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

import { PaymentStatus } from '@/generated/prisma/client';
import { appliquerAvantagesPaiement } from '@/features/fidelite/credit';
import { prisma } from '@/lib/prisma';

const URL_API = process.env.WAVE_API_URL ?? 'https://api.wave.com/v1';

export function entetesApiWave(body = ''): Record<string, string> {
  const apiKey = process.env.WAVE_API_KEY;
  if (!apiKey) throw new Error('Clé API Wave absente');
  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}` };
  if (body) headers['Content-Type'] = 'application/json';
  const signingSecret = process.env.WAVE_API_SIGNING_SECRET;
  if (signingSecret) {
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac('sha256', signingSecret)
      .update(`${timestamp}${body}`)
      .digest('hex');
    headers['Wave-Signature'] = `t=${timestamp},v1=${signature}`;
  }
  return headers;
}

export type SessionWave = {
  id: string;
  amount: string;
  currency: string;
  checkout_status: string;
  payment_status: string;
  client_reference: string | null;
  wave_launch_url?: string;
  transaction_id?: string;
};

export function verifierSignatureWave(signature: string | null, body: string): boolean {
  const secret = process.env.WAVE_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const parties = signature.split(',').map((partie) => partie.trim());
  const horodatage = parties.find((partie) => partie.startsWith('t='))?.slice(2);
  const signatures = parties
    .filter((partie) => partie.startsWith('v1='))
    .map((partie) => partie.slice(3));
  const timestamp = Number(horodatage);
  if (!horodatage || !Number.isInteger(timestamp) || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return false;

  const attendu = createHmac('sha256', secret).update(`${horodatage}${body}`).digest();
  return signatures.some((signatureRecue) => {
    if (!/^[a-f0-9]{64}$/i.test(signatureRecue)) return false;
    const recue = Buffer.from(signatureRecue, 'hex');
    return recue.length === attendu.length && timingSafeEqual(attendu, recue);
  });
}

function sessionValide(donnee: unknown): donnee is SessionWave {
  if (typeof donnee !== 'object' || donnee === null) return false;
  const session = donnee as Partial<SessionWave>;
  return (
    typeof session.id === 'string' &&
    typeof session.amount === 'string' &&
    typeof session.currency === 'string' &&
    typeof session.checkout_status === 'string' &&
    typeof session.payment_status === 'string'
  );
}

export async function lireSessionWave(sessionId: string): Promise<SessionWave | null> {
  const apiKey = process.env.WAVE_API_KEY;
  if (!apiKey || !/^cos-[a-zA-Z0-9-]{4,32}$/.test(sessionId)) return null;

  let base: URL;
  try {
    base = new URL(URL_API);
  } catch {
    return null;
  }
  if (base.protocol !== 'https:') return null;
  const endpoint = `${base.toString().replace(/\/$/, '')}/checkout/sessions/${encodeURIComponent(sessionId)}`;
  try {
    const reponse = await fetch(endpoint, {
      headers: entetesApiWave(),
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    });
    if (!reponse.ok) return null;
    const donnee: unknown = await reponse.json();
    return sessionValide(donnee) ? donnee : null;
  } catch {
    return null;
  }
}

export async function rechercherSessionWave(clientReference: string): Promise<SessionWave | null> {
  const apiKey = process.env.WAVE_API_KEY;
  if (!apiKey || clientReference.length > 255) return null;
  let base: URL;
  try {
    base = new URL(URL_API);
  } catch {
    return null;
  }
  if (base.protocol !== 'https:') return null;
  const endpoint = new URL(`${base.toString().replace(/\/$/, '')}/checkout/sessions/search`);
  endpoint.searchParams.set('client_reference', clientReference);
  try {
    const reponse = await fetch(endpoint, {
      headers: entetesApiWave(),
      cache: 'no-store',
      signal: AbortSignal.timeout(8_000),
    });
    if (!reponse.ok) return null;
    const resultat: unknown = await reponse.json();
    if (
      typeof resultat !== 'object' ||
      resultat === null ||
      !Array.isArray((resultat as { result?: unknown }).result)
    )
      return null;
    const session = (resultat as { result: unknown[] }).result.find(
      (element) => sessionValide(element) && element.client_reference === clientReference,
    );
    return sessionValide(session) ? session : null;
  } catch {
    return null;
  }
}

/** Vérifie les faits auprès de Wave puis applique le paiement une seule fois. */
export async function verifierEtAppliquerSessionWave(sessionId: string, clientReference?: string) {
  let paiement = await prisma.payment.findUnique({
    where: { providerRef: sessionId },
    select: {
      id: true,
      orderId: true,
      amount: true,
      status: true,
      order: { select: { total: true, status: true, customerId: true } },
    },
  });
  if (!paiement && clientReference && clientReference.length <= 255) {
    const candidat = await prisma.payment.findFirst({
      where: {
        orderId: clientReference,
        provider: 'WAVE',
        providerRef: null,
        status: PaymentStatus.INITIE,
      },
      select: { id: true },
    });
    if (candidat) {
      await prisma.payment.updateMany({
        where: { id: candidat.id, providerRef: null, status: PaymentStatus.INITIE },
        data: { providerRef: sessionId },
      });
      paiement = await prisma.payment.findUnique({
        where: { providerRef: sessionId },
        select: {
          id: true,
          orderId: true,
          amount: true,
          status: true,
          order: { select: { total: true, status: true, customerId: true } },
        },
      });
    }
  }
  if (!paiement) return 'introuvable' as const;

  const session = await lireSessionWave(sessionId);
  if (!session) return 'indisponible' as const;
  if (
    session.id !== sessionId ||
    session.client_reference !== paiement.orderId ||
    session.currency !== 'XOF' ||
    session.amount !== String(paiement.amount) ||
    paiement.amount !== paiement.order.total
  )
    return 'incoherent' as const;

  if (session.checkout_status !== 'complete' || session.payment_status !== 'succeeded') {
    if (session.checkout_status === 'expired') {
      await annulerSessionExpiree(paiement.id, paiement.orderId);
      return 'expire' as const;
    }
    return 'en_attente' as const;
  }
  if (paiement.status === PaymentStatus.SUCCES || paiement.order.status === 'PAYEE') {
    return 'paye' as const;
  }

  const applique = await prisma.$transaction(async (tx) => {
    const verrou = await tx.payment.updateMany({
      where: { id: paiement.id, status: PaymentStatus.INITIE },
      data: {
        status: PaymentStatus.SUCCES,
        verifiedAt: new Date(),
        rawPayload: JSON.parse(JSON.stringify(session)),
      },
    });
    if (verrou.count === 0) return false;

    const commande = await tx.order.updateMany({
      where: { id: paiement.orderId, status: 'EN_ATTENTE_PAIEMENT' },
      data: { status: 'PAYEE' },
    });
    if (commande.count !== 1) throw new Error('Commande non payable');
    await tx.orderStatusEvent.create({
      data: {
        orderId: paiement.orderId,
        status: 'PAYEE',
        note: 'Paiement Wave vérifié côté serveur.',
      },
    });
    // Points dépensés et code promo comptés maintenant, dans la transaction du
    // paiement : avant l'encaissement, le compte de fidélité n'est pas touché.
    await appliquerAvantagesPaiement(tx, paiement.orderId);
    await tx.cartItem.deleteMany({ where: { cart: { userId: paiement.order.customerId } } });
    return true;
  });

  if (applique) return 'paye' as const;
  const statut = await prisma.payment.findUnique({
    where: { id: paiement.id },
    select: { status: true },
  });
  return statut?.status === PaymentStatus.SUCCES ? ('paye' as const) : ('en_attente' as const);
}

async function annulerSessionExpiree(paymentId: string, orderId: string) {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: orderId, status: 'EN_ATTENTE_PAIEMENT' },
      include: { items: { select: { productId: true, quantity: true } } },
    });
    if (!order) return;
    const paiement = await tx.payment.updateMany({
      where: { id: paymentId, status: PaymentStatus.INITIE },
      data: { status: PaymentStatus.EXPIRE },
    });
    if (!paiement.count) return;
    const commande = await tx.order.updateMany({
      where: { id: order.id, status: 'EN_ATTENTE_PAIEMENT' },
      data: { status: 'ANNULEE' },
    });
    if (!commande.count) return;
    await tx.orderStatusEvent.create({
      data: { orderId: order.id, status: 'ANNULEE', note: 'Session de paiement Wave expirée.' },
    });
    for (const ligne of order.items) {
      await tx.product.update({
        where: { id: ligne.productId },
        data: { stock: { increment: ligne.quantity } },
      });
    }
  });
}

export function numeroCommande(): string {
  const date = new Date();
  const jour = `${String(date.getUTCFullYear()).slice(-2)}${String(date.getUTCMonth() + 1).padStart(2, '0')}${String(date.getUTCDate()).padStart(2, '0')}`;
  return `SM-${jour}-${randomBytes(3).toString('hex').toUpperCase()}`;
}
