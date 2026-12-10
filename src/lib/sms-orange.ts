import { Buffer } from 'node:buffer';

import { otp } from '@/config/site';

const TOKEN_URL = 'https://api.orange.com/oauth/v3/token';
const SMS_URL = 'https://api.orange.com/smsmessaging/v1';
const EMETTEUR_SENEGAL = 'tel:+2210000';

let jetonSms: { valeur: string; expireLe: number } | undefined;

async function obtenirJetonSms(): Promise<string> {
  if (jetonSms && jetonSms.expireLe > Date.now() + 60_000) return jetonSms.valeur;

  const identifiant = process.env.SMS_API_CLIENT_ID;
  const secret = process.env.SMS_API_CLIENT_SECRET;
  if (!identifiant || !secret) {
    throw new Error('Identifiants Orange SMS non configurés.');
  }

  const reponse = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${identifiant}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    },
    body: 'grant_type=client_credentials',
    cache: 'no-store',
  });
  if (!reponse.ok) throw new Error(`Orange OAuth SMS a répondu ${reponse.status}.`);

  const donnees = (await reponse.json()) as { access_token?: string; expires_in?: number | string };
  if (!donnees.access_token) throw new Error('Orange OAuth SMS n’a pas fourni de jeton.');

  jetonSms = {
    valeur: donnees.access_token,
    expireLe: Date.now() + Number(donnees.expires_in ?? 3600) * 1000,
  };
  return jetonSms.valeur;
}

/** Envoie un code de vérification via l’API SMS Orange Sénégal. */
export async function envoyerCodeSmsSenMarche(numero: string, code: string) {
  const nomEmetteur = process.env.SMS_SENDER_NAME ?? 'SENMARCHE';
  if (!/^[a-zA-Z0-9 ]{1,11}$/.test(nomEmetteur)) {
    throw new Error('Le nom d’émetteur SMS doit contenir au plus 11 caractères alphanumériques.');
  }

  const reponse = await fetch(
    `${SMS_URL}/outbound/${encodeURIComponent(EMETTEUR_SENEGAL)}/requests`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${await obtenirJetonSms()}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        outboundSMSMessageRequest: {
          address: `tel:${numero}`,
          senderAddress: EMETTEUR_SENEGAL,
          senderName: nomEmetteur,
          outboundSMSTextMessage: {
            message: `Code Sen Marché : ${code}. Valable ${otp.validiteMinutes} minutes.`,
          },
        },
      }),
      cache: 'no-store',
    },
  );

  if (reponse.status === 401) {
    jetonSms = undefined;
    throw new Error('Orange SMS a refusé le jeton.');
  }
  if (!reponse.ok) throw new Error(`Orange SMS a répondu ${reponse.status}.`);
}
