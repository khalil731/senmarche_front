import { z } from 'zod';
import { site } from '@/config/site';

export function echapperHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

/** Couleurs de `styles/tokens.css`, recopiées ici : un client mail ne lit pas de variables CSS. */
const C = {
  baobab: '#0b6e4f',
  foret: '#06372d',
  vertVif: '#18a15f',
  soleil: '#ffc53d',
  orange: '#ff8a00',
  piment: '#e23d28',
  sable: '#f6ebdd',
  teranga: '#fffdf9',
  nuit: '#14121f',
  gris: '#5d5866',
  bord: '#e8dfd2',
  soft: '#d9f2e3',
} as const;

const POLICE = "'Helvetica Neue',Helvetica,Arial,sans-serif";

/** Logo servi par le site : les clients mail n'affichent ni SVG ni image en data URI. */
function urlLogo() {
  return `${site.url.replace(/\/$/, '')}/mail/logo-sen-marche.png`;
}

/**
 * Gabarit des e-mails Sen Marché (refonte du 19 déc. 2026).
 *
 * En-tête vert baobab avec le logo, lisere aux couleurs du marché, code mis en
 * valeur dans sa carte, bouton arrondi, pied de page. HTML volontairement en
 * tables et styles intégrés : c'est ce que Gmail, Outlook et les applications
 * mobiles savent afficher. Tout texte dynamique passe par `echapperHtml()`.
 */
export function modeleMail(
  titre: string,
  lignes: string[],
  action?: { texte: string; url: string },
  code?: string,
) {
  const e = echapperHtml;
  if (action && !['http:', 'https:'].includes(new URL(action.url).protocol))
    throw new Error('URL mail invalide');

  const apercu = code ? `${titre} : ${code}` : (lignes[0] ?? titre);

  const lisere = [C.soleil, C.orange, C.piment, C.vertVif, C.baobab]
    .map(
      (c) =>
        `<td width="20%" height="6" style="background:${c};font-size:0;line-height:0">&nbsp;</td>`,
    )
    .join('');

  const blocCode = code
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:4px 0 24px">
<tr><td align="center" style="background:${C.sable};border:2px dashed ${C.baobab};border-radius:18px;padding:22px 12px">
<p style="margin:0 0 8px;font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:${C.baobab}">Votre code</p>
<p style="margin:0;font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:38px;line-height:1.1;font-weight:bold;letter-spacing:10px;color:${C.foret}">${e(code)}</p>
</td></tr></table>`
    : '';

  const blocAction = action
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0 12px"><tr>
<td style="background:${C.baobab};border-radius:999px;box-shadow:0 8px 18px rgba(11,110,79,.28)">
<a href="${e(action.url)}" style="display:inline-block;padding:15px 28px;font-family:${POLICE};font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:999px">${e(action.texte)} &rarr;</a>
</td></tr></table>
<p style="margin:0;font-size:12px;line-height:1.5;color:${C.gris};word-break:break-all">Le bouton ne marche pas ? Copiez ce lien : <a href="${e(action.url)}" style="color:${C.baobab}">${e(action.url)}</a></p>`
    : '';

  const paragraphes = lignes
    .map(
      (l) =>
        `<p style="margin:0 0 14px;font-size:16px;line-height:1.6;color:${C.nuit}">${e(l)}</p>`,
    )
    .join('');

  return `<!doctype html>
<html lang="fr"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light">
<title>${e(titre)}</title>
</head>
<body style="margin:0;padding:0;background:${C.sable};font-family:${POLICE};color:${C.nuit};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent">${e(apercu)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${C.sable}">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:${C.teranga};border-radius:24px;overflow:hidden;box-shadow:0 18px 40px rgba(6,55,45,.12)">

<tr><td style="background:${C.baobab};background-image:linear-gradient(135deg,${C.baobab} 0%,${C.foret} 100%);padding:28px 28px 26px">
<table role="presentation" cellspacing="0" cellpadding="0"><tr>
<td style="padding-right:14px;vertical-align:middle"><img src="${e(urlLogo())}" width="56" height="56" alt="" style="display:block;border:0;border-radius:16px"></td>
<td style="vertical-align:middle">
<p style="margin:0;font-size:26px;line-height:1.1;font-weight:800;color:#ffffff;letter-spacing:-.5px">${e(site.nom)}</p>
<p style="margin:6px 0 0;font-size:13px;line-height:1.4;color:${C.soleil}">${e(site.promesse)}</p>
</td></tr></table>
</td></tr>

<tr><td style="padding:0"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>${lisere}</tr></table></td></tr>

<tr><td style="padding:32px 28px 28px;overflow-wrap:anywhere">
<h1 style="margin:0 0 20px;font-size:26px;line-height:1.25;font-weight:800;color:${C.foret};letter-spacing:-.3px">${e(titre)}</h1>
${blocCode}${paragraphes}${blocAction}
</td></tr>

<tr><td style="padding:0 28px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>
<td style="background:${C.soft};border-radius:14px;padding:14px 16px;font-size:13px;line-height:1.5;color:${C.foret}">&#128274; Ne communiquez jamais un code de connexion, même à notre équipe.</td>
</tr></table></td></tr>

<tr><td align="center" style="padding:26px 28px 30px">
<p style="margin:0;font-size:14px;font-weight:bold;color:${C.baobab}">${e(site.nom)}</p>
<p style="margin:6px 0 0;font-size:12px;line-height:1.5;color:${C.gris}">${e(site.accroche)}<br>Message automatique, merci de ne pas y répondre.</p>
</td></tr>

</table>
</td></tr></table>
</body></html>`;
}

export function mailConfigure() {
  return Boolean(
    process.env.BREVO_API_KEY && z.email().safeParse(process.env.SENMARCHE_MAIL_FROM).success,
  );
}

export async function envoyerMail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const key = process.env.BREVO_API_KEY;
  const from = process.env.SENMARCHE_MAIL_FROM;
  if (!mailConfigure() || !key || !from) throw new Error('Service mail non configuré');
  if (!z.email().safeParse(message.to).success || message.to.toLowerCase().endsWith('.invalid'))
    throw new Error('Destinataire invalide');
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    signal: AbortSignal.timeout(8000),
    headers: { 'api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sender: { name: site.nom, email: from },
      to: [{ email: message.to }],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    }),
  });
  // Ne pas journaliser les adresses, les codes ou la réponse du prestataire.
  if (!response.ok) throw new Error('Envoi du mail refusé');
}
