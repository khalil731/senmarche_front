import { z } from 'zod';
import { site } from '@/config/site';

export function echapperHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  );
}

/** HTML volontairement en tables et styles intégrés pour les clients mail. */
export function modeleMail(
  titre: string,
  lignes: string[],
  action?: { texte: string; url: string },
  code?: string,
) {
  const e = echapperHtml;
  if (action && !['http:', 'https:'].includes(new URL(action.url).protocol))
    throw new Error('URL mail invalide');
  return `<!doctype html><html lang="fr"><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"><title>${e(titre)}</title></head><body style="margin:0;background:#f6ebdd;color:#14121f;font-family:Arial,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fffdf9;border-radius:20px;overflow:hidden"><tr><td style="background:#0b6e4f;padding:28px;color:#ffffff"><span aria-hidden="true" style="display:inline-block;background:#ffc53d;color:#06372d;border-radius:12px;padding:8px;font-weight:bold">SM</span> <strong style="font-size:26px">${e(site.nom)}</strong><p style="margin:12px 0 0;font-size:14px">${e(site.promesse)}</p></td></tr><tr><td style="padding:28px;line-height:1.6;overflow-wrap:anywhere"><h1 style="font-size:24px;line-height:1.3;margin:0 0 20px">${e(titre)}</h1>${code ? `<p style="background:#f6ebdd;border-radius:12px;padding:20px;text-align:center;font-size:32px;font-weight:bold;letter-spacing:6px">${e(code)}</p>` : ''}${lignes.map((l) => `<p>${e(l)}</p>`).join('')}${action ? `<p style="margin:28px 0"><a href="${e(action.url)}" style="display:inline-block;background:#0b6e4f;color:#ffffff;padding:14px 22px;border-radius:24px;text-decoration:none;font-weight:bold">${e(action.texte)}</a></p><p style="font-size:12px;word-break:break-all">${e(action.url)}</p>` : ''}</td></tr><tr><td style="padding:20px 28px;border-top:1px solid #e8dfd2;font-size:12px;color:#5d5866">${e(site.nom)} · Message automatique. Ne communiquez jamais votre code de connexion.</td></tr></table></td></tr></table></body></html>`;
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
