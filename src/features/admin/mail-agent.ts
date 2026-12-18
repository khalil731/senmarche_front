import { emailAffichable } from '../auth/email';
import type { Profil } from './profils';
import { libelles } from './permissions';

export async function notifierAgent(email: string | null | undefined, profil: Profil) {
  const to = emailAffichable(email);
  if (!to || to.endsWith('.invalid'))
    return 'Adresse e-mail absente ou de test. Notification dans l’application uniquement.';
  const key = process.env.RESEND_API_KEY;
  const from = process.env.SENMARCHE_MAIL_FROM;
  const base = process.env.NEXT_PUBLIC_APP_URL;
  if (!key || !from || !base)
    return 'Service mail non configuré. Notification dans l’application uniquement.';
  try {
    const reponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(6000),
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        subject: 'Sen Marché · Votre accès agent',
        text: [
          'Bonjour,',
          'Votre profil Sen Marché est désormais « ' + profil.nom + ' ».',
          'Actions autorisées',
          ...profil.actions.map((a) => '• ' + libelles[a]),
          'Connectez-vous avec votre numéro de téléphone sur ' +
            new URL('/fr/connexion', base).href,
          'Ne communiquez jamais votre code SMS.',
        ].join('\n'),
      }),
    });
    if (reponse.ok) return 'E-mail accepté par le service d’envoi.';
  } catch {}
  return 'Échec de l’envoi du mail. Le profil reste disponible dans l’application.';
}
