import { z } from 'zod';

/**
 * E-mail du compte : facultatif, utilisable pour la connexion par code Brevo.
 *
 * Un compte créé par OTP reçoit un e-mail technique
 * (`221771234567@phone.senmarche.invalid`) parce que Better Auth en exige un.
 * Ce n'est pas une adresse : elle ne s'affiche pas au client et ne reçoit
 * rien. Le client peut en déclarer une vraie s'il le souhaite — pour un reçu,
 * plus tard — ou n'en déclarer aucune. La connexion par e-mail permet la recette sans SMS.
 *
 * Module pur : utilisable côté client comme côté serveur.
 */

export const DOMAINE_TECHNIQUE = '@phone.senmarche.invalid';

/** Vrai pour l'adresse de remplissage créée à l'inscription par OTP. */
export function estEmailTechnique(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().endsWith(DOMAINE_TECHNIQUE);
}

/** L'adresse à montrer au client : rien, si c'est l'adresse technique. */
export function emailAffichable(email: string | null | undefined): string | null {
  return !email || estEmailTechnique(email) ? null : email;
}

/**
 * Champ e-mail facultatif d'un formulaire.
 *
 * La chaîne vide vaut « je n'en mets pas » et devient `null` : un champ laissé
 * vide ne doit pas écrire `""` dans une colonne unique, sinon le deuxième
 * client sans e-mail entre en collision avec le premier.
 */
export const emailFacultatifSchema = z
  .union([z.literal(''), z.string().trim().toLowerCase().email().max(120)])
  .transform((valeur) => (valeur === '' ? null : valeur))
  .refine((valeur) => valeur === null || !estEmailTechnique(valeur), {
    message: 'email-reserve',
  });

/**
 * Adresse technique d'un compte ouvert sans e-mail.
 *
 * Même forme que celle fabriquée par Better Auth à l'inscription par OTP, pour
 * qu'un compte créé par l'administratrice et un compte créé par le client se
 * ressemblent trait pour trait.
 */
export function emailTechniquePour(telephone: string): string {
  return `${telephone.replace(/\D/g, '')}${DOMAINE_TECHNIQUE}`;
}
