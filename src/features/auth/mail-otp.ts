import { otp as regles, site } from '@/config/site';
import { envoyerMail, modeleMail } from '@/lib/mail';

export async function envoyerCodeEmail(email: string, code: string) {
  const titre = 'Votre code de connexion';
  const lignes = [
    'Saisissez ce code dans la page de connexion Sen Marché.',
    `Il expire dans ${regles.validiteMinutes} minutes et ne peut servir qu’une fois.`,
    'Vous n’avez pas demandé ce code ? Ignorez simplement cet e-mail.',
  ];
  await envoyerMail({
    to: email,
    subject: `${site.nom} · ${titre}`,
    text: [titre, code, ...lignes].join('\n\n'),
    html: modeleMail(titre, lignes, undefined, code),
  });
}
