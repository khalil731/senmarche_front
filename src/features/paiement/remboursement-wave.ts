import { entetesApiWave } from '@/features/paiement/wave';

/**
 * Remboursement Wave (tâche 3.22).
 *
 * `POST /v1/checkout/sessions/:id/refund` — aucun paramètre, corps vide, HTTP
 * 200 quand l'argent est rendu. Wave documente que rembourser deux fois la même
 * session ne crée pas de seconde transaction et répond 200 : l'appel est donc
 * idempotent de leur côté, ce qui nous protège d'un double clic même si notre
 * verrou en base sautait.
 *
 * Wave ne connaît pas le remboursement partiel : la somme rendue est toujours
 * celle de la session (voir `montantAutorise`).
 */

const URL_API = process.env.WAVE_API_URL ?? 'https://api.wave.com/v1';

export type ResultatRemboursementWave =
  | { ok: true }
  | { ok: false; definitif: boolean; erreur: string };

export async function rembourserSessionWave(
  sessionId: string,
): Promise<ResultatRemboursementWave> {
  if (!process.env.WAVE_API_KEY) {
    return { ok: false, definitif: true, erreur: 'cle-wave-absente' };
  }
  if (!/^cos-[a-zA-Z0-9-]{4,32}$/.test(sessionId)) {
    return { ok: false, definitif: true, erreur: 'identifiant-session-invalide' };
  }

  let base: URL;
  try {
    base = new URL(URL_API);
  } catch {
    return { ok: false, definitif: true, erreur: 'url-api-invalide' };
  }
  if (base.protocol !== 'https:') {
    return { ok: false, definitif: true, erreur: 'url-api-non-https' };
  }

  const endpoint = `${base.toString().replace(/\/$/, '')}/checkout/sessions/${encodeURIComponent(sessionId)}/refund`;
  try {
    const reponse = await fetch(endpoint, {
      method: 'POST',
      headers: entetesApiWave(),
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    if (reponse.ok) return { ok: true };

    const texte = (await reponse.text().catch(() => '')).slice(0, 300);
    // 4xx : Wave a tranché (session inconnue, paiement jamais abouti, compte
    // bloqué, solde insuffisant) — réessayer ne changerait rien aujourd'hui.
    // 5xx et réseau : état inconnu, la reprise est légitime.
    return {
      ok: false,
      definitif: reponse.status >= 400 && reponse.status < 500,
      erreur: `http-${reponse.status} ${texte}`.trim(),
    };
  } catch (erreur) {
    return {
      ok: false,
      definitif: false,
      erreur: erreur instanceof Error ? erreur.message.slice(0, 300) : 'erreur-reseau',
    };
  }
}
