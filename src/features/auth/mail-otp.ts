import { otp as regles, site } from '@/config/site';
import { envoyerMail, modeleMail } from '@/lib/mail';

export async function envoyerCodeEmail(email: string, code: string) {
  const titre = 'Votre code de connexion';
  const lignes = [
    'Saisissez ce code dans la page de connexion Sen Marché.',
    `Il expire dans ${regles.validiteMinutes} minutes et ne peut servir qu’une fois.`,
    'Vous n’avez pas demandé ce code ? Ignorez cet e-mail. Ne transmettez ce code à personne, même à notre équipe.',
  ];
  await envoyerMail({
    to: email,
    subject: `${site.nom} · ${titre}`,
    text: [titre, code, ...lignes].join('\n\n'),
    html: modeleMail(titre, lignes, undefined, code),
  });
}
