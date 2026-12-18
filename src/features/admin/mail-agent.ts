import { emailAffichable } from '../auth/email';
import type { Profil } from './profils';
import { libelles } from './permissions';
import { envoyerMail, mailConfigure, modeleMail } from '@/lib/mail';
import { site } from '@/config/site';

export async function notifierAgent(
  email: string | null | undefined,
  profil: Pick<Profil, 'nom' | 'actions'>,
) {
  const to = emailAffichable(email);
  if (!to || to.toLowerCase().endsWith('.invalid'))
    return 'Adresse e-mail absente ou de test. Notification dans l’application uniquement.';
  if (!mailConfigure())
    return 'Service mail non configuré. Notification dans l’application uniquement.';
  try {
    const url = new URL('/fr/connexion', site.url).href;
    const lignes = [
      'Bonjour,',
      `Votre profil Sen Marché est désormais « ${profil.nom} ».`,
      ...(profil.actions.length
        ? ['Actions autorisées :', ...profil.actions.map((a) => '• ' + libelles[a])]
        : []),
      'Sur la page de connexion, choisissez E-mail et saisissez cette adresse. Vous recevrez un code à usage unique pour accéder à votre espace.',
      'Aucun mot de passe à créer. Ne communiquez jamais votre code de connexion.',
    ];
    await envoyerMail({
      to,
      subject: 'Sen Marché · Votre accès',
      text: [...lignes, url].join('\n'),
      html: modeleMail('Votre espace vous attend', lignes, { texte: 'Accéder à Sen Marché', url }),
    });
    return 'E-mail accepté par le service d’envoi.';
  } catch {
    return 'Échec de l’envoi du mail. Le compte reste disponible dans l’application.';
  }
}
