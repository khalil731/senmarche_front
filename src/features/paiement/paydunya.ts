import { createHash, timingSafeEqual } from 'node:crypto';

const racine =
  process.env.PAYDUNYA_MODE === 'sandbox'
    ? 'https://app.paydunya.com/sandbox-api/v1'
    : 'https://app.paydunya.com/api/v1';

function entetesPayDunya(): Record<string, string> | null {
  const master = process.env.PAYDUNYA_MASTER_KEY;
  const privee = process.env.PAYDUNYA_PRIVATE_KEY;
  const token = process.env.PAYDUNYA_TOKEN;
  if (!master || !privee || !token) return null;
  return {
    'Content-Type': 'application/json',
    'PAYDUNYA-MASTER-KEY': master,
    'PAYDUNYA-PRIVATE-KEY': privee,
    'PAYDUNYA-TOKEN': token,
  };
}

export function paydunyaConfigure(): boolean {
  return process.env.PAYMENT_AGGREGATOR === 'paydunya' && entetesPayDunya() !== null;
}

export async function creerFactureOrangeDunya(input: {
  amount: number;
  orderId: string;
  successUrl: string;
  cancelUrl: string;
  callbackUrl: string;
}): Promise<
  | { ok: true; token: string; checkoutUrl: string; raw: unknown }
  | { ok: false; refusDefinitif: boolean }
> {
  const headers = entetesPayDunya();
  if (!headers) return { ok: false, refusDefinitif: true };
  try {
    const response = await fetch(`${racine}/checkout-invoice/create`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        invoice: {
          total_amount: input.amount,
          description: `Commande Sen Marché ${input.orderId}`,
          channels: ['orange-money-senegal'],
        },
        store: { name: 'Sen Marché' },
        custom_data: { order_id: input.orderId },
        actions: {
          return_url: input.successUrl,
          cancel_url: input.cancelUrl,
          callback_url: input.callbackUrl,
        },
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { ok: false, refusDefinitif: response.status < 500 };
    const raw: unknown = await response.json();
    if (typeof raw !== 'object' || raw === null) return { ok: false, refusDefinitif: false };
    const data = raw as { response_code?: unknown; response_text?: unknown; token?: unknown };
    if (data.response_code !== '00') return { ok: false, refusDefinitif: true };
    if (typeof data.token !== 'string' || !/^[a-zA-Z0-9_-]{1,255}$/.test(data.token)) {
      return { ok: false, refusDefinitif: false };
    }
    const checkoutUrl = new URL(typeof data.response_text === 'string' ? data.response_text : '');
    if (
      checkoutUrl.protocol !== 'https:' ||
      checkoutUrl.hostname !== 'app.paydunya.com' ||
      !checkoutUrl.pathname.includes('checkout/invoice')
    )
      return { ok: false, refusDefinitif: false };
    return { ok: true, token: data.token, checkoutUrl: checkoutUrl.toString(), raw };
  } catch {
    return { ok: false, refusDefinitif: false };
  }
}

export type FacturePayDunya = {
  token: string;
  total: number;
  orderId?: string;
  status: 'completed' | 'pending' | 'cancelled' | 'failed';
  raw: unknown;
};

export async function confirmerFacturePayDunya(token: string): Promise<FacturePayDunya | null> {
  const headers = entetesPayDunya();
  if (!headers || token.length > 255 || !/^[a-zA-Z0-9_-]+$/.test(token)) return null;
  try {
    const response = await fetch(
      `${racine}/checkout-invoice/confirm/${encodeURIComponent(token)}`,
      { headers, cache: 'no-store', signal: AbortSignal.timeout(8_000) },
    );
    if (!response.ok) return null;
    const raw: unknown = await response.json();
    if (typeof raw !== 'object' || raw === null) return null;
    const data = raw as {
      response_code?: unknown;
      hash?: unknown;
      status?: unknown;
      invoice?: { token?: unknown; total_amount?: unknown };
      custom_data?: { order_id?: unknown };
    };
    if (
      data.response_code !== '00' ||
      !verifierHashPayDunya(data.hash) ||
      data.invoice?.token !== token ||
      !['completed', 'pending', 'cancelled', 'failed'].includes(String(data.status))
    )
      return null;
    const amount = Number(data.invoice.total_amount);
    if (!Number.isSafeInteger(amount) || amount < 1) return null;
    return {
      token,
      total: amount,
      orderId:
        typeof data.custom_data?.order_id === 'string' ? data.custom_data.order_id : undefined,
      status: data.status as FacturePayDunya['status'],
      raw,
    };
  } catch {
    return null;
  }
}

export function verifierHashPayDunya(hash: unknown): boolean {
  const master = process.env.PAYDUNYA_MASTER_KEY;
  if (typeof hash !== 'string' || !master || !/^[a-f0-9]{128}$/i.test(hash)) return false;
  const attendu = createHash('sha512').update(master).digest();
  const recu = Buffer.from(hash, 'hex');
  return recu.length === attendu.length && timingSafeEqual(attendu, recu);
}
