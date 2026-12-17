/**
 * Remboursement Orange Money via PayDunya (tâche 3.22).
 *
 * PayDunya n'a **pas** d'API de remboursement : rendre l'argent d'une facture
 * encaissée se fait avec l'API de déboursement (« API PUSH »), qui envoie une
 * somme vers un portefeuille. Trois appels, dans cet ordre :
 *
 *   1. `POST /disburse/get-invoice`   → crée un jeton (`disburse_token`)
 *   2. `POST /disburse/submit-invoice` → exécute (`success` | `pending` | `failed`)
 *   3. `POST /disburse/check-status`   → relit un jeton quand la réponse manque
 *
 * Idempotence : `disburse_id` est notre propre référence, et PayDunya refuse un
 * `disburse_id` déjà utilisé (code 5000). On y met l'identifiant du
 * remboursement : deux envois ne peuvent pas créer deux virements. En cas de
 * réponse perdue, on relit le jeton plutôt que d'en créer un second.
 *
 * Le montant doit être un entier en XOF, et `account_alias` le numéro du
 * bénéficiaire **sans indicatif** (voir `aliasPaydunya`).
 */

const racineDisburse =
  process.env.PAYDUNYA_DISBURSE_URL ??
  (process.env.PAYDUNYA_MODE === 'sandbox'
    ? 'https://app.paydunya.com/sandbox-api/v2/disburse'
    : 'https://app.paydunya.com/api/v2/disburse');

/** Portefeuille visé. Le client a payé en Orange Money : il est remboursé là. */
export const MODE_RETRAIT_ORANGE = 'orange-money-senegal';

function entetes(): Record<string, string> | null {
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

export type EtatDeboursement = 'created' | 'pending' | 'success' | 'failed' | 'inconnu';

export type ResultatDeboursement =
  | { ok: true; etat: 'success' | 'pending'; jeton: string; brut: unknown }
  | { ok: false; definitif: boolean; erreur: string; jeton?: string };

async function appeler(
  chemin: string,
  corps: Record<string, unknown>,
): Promise<{ ok: true; donnees: Record<string, unknown> } | { ok: false; definitif: boolean; erreur: string }> {
  const headers = entetes();
  if (!headers) return { ok: false, definitif: true, erreur: 'cles-paydunya-absentes' };
  try {
    const reponse = await fetch(`${racineDisburse}/${chemin}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(corps),
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    });
    const brut: unknown = await reponse.json().catch(() => null);
    if (typeof brut !== 'object' || brut === null) {
      return { ok: false, definitif: reponse.status >= 400 && reponse.status < 500, erreur: `http-${reponse.status}` };
    }
    return { ok: true, donnees: brut as Record<string, unknown> };
  } catch (erreur) {
    return {
      ok: false,
      definitif: false,
      erreur: erreur instanceof Error ? erreur.message.slice(0, 300) : 'erreur-reseau',
    };
  }
}

function texte(valeur: unknown): string {
  return typeof valeur === 'string' ? valeur.slice(0, 300) : '';
}

/**
 * Crée le jeton de déboursement.
 *
 * `callback_url` est obligatoire et doit être joignable : PayDunya refuse la
 * transaction sinon (code 4002). C'est aussi par là qu'arrive le statut final.
 */
export async function creerJetonDeboursement(input: {
  alias: string;
  montant: number;
  callbackUrl: string;
}): Promise<{ ok: true; jeton: string } | { ok: false; definitif: boolean; erreur: string }> {
  if (!/^[0-9]{9}$/.test(input.alias)) {
    return { ok: false, definitif: true, erreur: 'numero-beneficiaire-invalide' };
  }
  if (!Number.isInteger(input.montant) || input.montant <= 0) {
    return { ok: false, definitif: true, erreur: 'montant-invalide' };
  }

  const reponse = await appeler('get-invoice', {
    account_alias: input.alias,
    amount: input.montant,
    withdraw_mode: MODE_RETRAIT_ORANGE,
    callback_url: input.callbackUrl,
  });
  if (!reponse.ok) return reponse;

  const { response_code, response_text, disburse_token } = reponse.donnees;
  if (response_code !== '00' || typeof disburse_token !== 'string' || !disburse_token) {
    // 4002 = solde marchand insuffisant ou callback injoignable : définitif
    // tant que personne n'a rechargé le compte. 5000 = incident chez eux.
    return {
      ok: false,
      definitif: response_code !== '5000',
      erreur: `${texte(response_code)} ${texte(response_text)}`.trim() || 'jeton-refuse',
    };
  }
  return { ok: true, jeton: disburse_token.slice(0, 255) };
}

/** Exécute le déboursement déjà créé. `reference` devient le `disburse_id`. */
export async function soumettreDeboursement(
  jeton: string,
  reference: string,
): Promise<ResultatDeboursement> {
  const reponse = await appeler('submit-invoice', {
    disburse_invoice: jeton,
    disburse_id: reference,
  });
  if (!reponse.ok) return { ...reponse, jeton };

  const { response_code, status, response_text } = reponse.donnees;
  const etat = texte(status).toLowerCase();
  if (response_code === '00' && (etat === 'success' || etat === '')) {
    // Plusieurs portefeuilles répondent 00 sans champ `status` quand c'est fait.
    return { ok: true, etat: 'success', jeton, brut: reponse.donnees };
  }
  if (etat === 'pending' || response_code === '00') {
    return { ok: true, etat: 'pending', jeton, brut: reponse.donnees };
  }
  return {
    ok: false,
    definitif: false, // la doc demande de relire le statut avant de conclure
    erreur: `${texte(response_code)} ${texte(response_text)}`.trim() || 'deboursement-refuse',
    jeton,
  };
}

/**
 * Relit l'état d'un jeton.
 *
 * La documentation est explicite : après une réponse autre que `00`, on vérifie
 * avec ce point d'entrée avant toute reprise. `created` veut dire que le jeton
 * existe mais n'a jamais été exécuté — il faut resoumettre **le même**.
 */
export async function lireStatutDeboursement(
  jeton: string,
): Promise<{ ok: true; etat: EtatDeboursement; brut: unknown } | { ok: false; erreur: string }> {
  const reponse = await appeler('check-status', { disburse_invoice: jeton });
  if (!reponse.ok) return { ok: false, erreur: reponse.erreur };

  const etat = texte(reponse.donnees.status).toLowerCase();
  const connus: EtatDeboursement[] = ['created', 'pending', 'success', 'failed'];
  return {
    ok: true,
    etat: connus.includes(etat as EtatDeboursement) ? (etat as EtatDeboursement) : 'inconnu',
    brut: reponse.donnees,
  };
}
