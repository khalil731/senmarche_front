'use server';

import { headers } from 'next/headers';
import { getLocale } from 'next-intl/server';

import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  annulerCommandePaiement,
  preparerCommandePaiement,
  type ErreurPaiement,
} from '@/features/paiement/commande';
import { creerFactureOrangeDunya, paydunyaConfigure } from '@/features/paiement/paydunya';
import { entetesApiWave, rechercherSessionWave } from '@/features/paiement/wave';

type ResultatCheckout = { ok: true; checkoutUrl: string } | { ok: false; reason: ErreurPaiement };

/** Avantages demandés au panier : points de fidélité et code promo (3.7, 3.9). */
export type Avantages = { points?: number; codePromo?: string };

export async function creerSessionWave(
  addressId: string,
  slot: string,
  avantages: Avantages = {},
): Promise<ResultatCheckout> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, reason: 'non-connecte' };
  if (!process.env.WAVE_API_KEY) return { ok: false, reason: 'configuration' };
  const base = baseApplication();
  if (!base) return { ok: false, reason: 'configuration' };

  const preparation = await preparerCommandePaiement(
    session.user.id,
    addressId,
    slot,
    'WAVE',
    avantages.points ?? 0,
    avantages.codePromo,
  );
  if (typeof preparation === 'string') return { ok: false, reason: preparation };
  if (preparation.kind === 'existant') {
    return urlCheckoutValide(preparation.checkoutUrl, 'pay.wave.com')
      ? { ok: true, checkoutUrl: preparation.checkoutUrl }
      : { ok: false, reason: 'indisponible' };
  }

  const locale = await getLocale();
  const number = encodeURIComponent(preparation.orderNumber);
  const successUrl = `${base.origin}/${locale}/commande/${number}?retour=wave`;
  const errorUrl = `${base.origin}/${locale}/commande/${number}?retour=echec`;
  const apiBase = process.env.WAVE_API_URL ?? 'https://api.wave.com/v1';
  let facture: unknown;
  let refusDefinitif = false;
  try {
    const api = new URL(apiBase);
    if (api.protocol !== 'https:') throw new Error('API Wave non sécurisée');
    const body = JSON.stringify({
      amount: String(preparation.total),
      currency: 'XOF',
      client_reference: preparation.orderId,
      success_url: successUrl,
      error_url: errorUrl,
    });
    const response = await fetch(`${api.toString().replace(/\/$/, '')}/checkout/sessions`, {
      method: 'POST',
      headers: entetesApiWave(body),
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      refusDefinitif = response.status < 500;
      throw new Error('Échec API Wave');
    }
    facture = await response.json();
  } catch {
    if (refusDefinitif) {
      await annulerCommandePaiement(preparation.orderId, preparation.paymentId, 'ECHEC');
      return { ok: false, reason: 'indisponible' };
    }
    facture = await rechercherSessionWave(preparation.orderId);
    if (!facture) return { ok: false, reason: 'indisponible' };
  }

  const data = facture as {
    id?: unknown;
    amount?: unknown;
    currency?: unknown;
    client_reference?: unknown;
    wave_launch_url?: unknown;
  };
  if (
    typeof data.id !== 'string' ||
    !/^cos-[a-zA-Z0-9-]{4,32}$/.test(data.id) ||
    data.amount !== String(preparation.total) ||
    data.currency !== 'XOF' ||
    data.client_reference !== preparation.orderId ||
    !urlCheckoutValide(data.wave_launch_url, 'pay.wave.com')
  ) {
    const recovered = await rechercherSessionWave(preparation.orderId);
    if (
      !recovered?.wave_launch_url ||
      !urlCheckoutValide(recovered.wave_launch_url, 'pay.wave.com')
    ) {
      return { ok: false, reason: 'indisponible' };
    }
    data.id = recovered.id;
    data.wave_launch_url = recovered.wave_launch_url;
    facture = recovered;
  }

  const checkoutUrl = String(data.wave_launch_url);
  await prisma.payment.update({
    where: { id: preparation.paymentId },
    data: {
      providerRef: String(data.id),
      checkoutUrl,
      rawPayload: JSON.parse(JSON.stringify(facture)),
    },
  });
  return { ok: true, checkoutUrl };
}

export async function creerSessionOrangeMoney(
  addressId: string,
  slot: string,
  avantages: Avantages = {},
): Promise<ResultatCheckout> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, reason: 'non-connecte' };
  if (!paydunyaConfigure()) return { ok: false, reason: 'configuration' };
  const base = baseApplication();
  if (!base) return { ok: false, reason: 'configuration' };

  const preparation = await preparerCommandePaiement(
    session.user.id,
    addressId,
    slot,
    'AGREGATEUR',
    avantages.points ?? 0,
    avantages.codePromo,
  );
  if (typeof preparation === 'string') return { ok: false, reason: preparation };
  if (preparation.kind === 'existant') {
    const hote = preparation.provider === 'WAVE' ? 'pay.wave.com' : 'app.paydunya.com';
    return urlCheckoutValide(preparation.checkoutUrl, hote)
      ? { ok: true, checkoutUrl: preparation.checkoutUrl }
      : { ok: false, reason: 'indisponible' };
  }

  const locale = await getLocale();
  const number = encodeURIComponent(preparation.orderNumber);
  const checkoutUrlBase = `${base.origin}/${locale}/commande/${number}`;
  const facture = await creerFactureOrangeDunya({
    amount: preparation.total,
    orderId: preparation.orderId,
    successUrl: `${checkoutUrlBase}?retour=orange-money`,
    cancelUrl: `${checkoutUrlBase}?retour=annulation`,
    callbackUrl: `${base.origin}/api/paiements/paydunya/ipn`,
  });
  if (!facture.ok) {
    if (facture.refusDefinitif) {
      await annulerCommandePaiement(preparation.orderId, preparation.paymentId, 'ECHEC');
    }
    return { ok: false, reason: 'indisponible' };
  }

  await prisma.payment.update({
    where: { id: preparation.paymentId },
    data: {
      providerRef: facture.token,
      checkoutUrl: facture.checkoutUrl,
      rawPayload: { gateway: 'paydunya', invoice: JSON.parse(JSON.stringify(facture.raw)) },
    },
  });
  return { ok: true, checkoutUrl: facture.checkoutUrl };
}

function baseApplication(): URL | null {
  try {
    const base = new URL(process.env.NEXT_PUBLIC_APP_URL ?? '');
    return base.protocol === 'https:' ? base : null;
  } catch {
    return null;
  }
}

function urlCheckoutValide(value: unknown, host: string): value is string {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === host;
  } catch {
    return false;
  }
}
