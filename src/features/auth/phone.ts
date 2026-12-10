import { z } from 'zod';

/** Numéro international sénégalais : +221 suivi de 9 chiffres. */
export const telephoneSenegalSchema = z.string().regex(/^\+221[0-9]{9}$/);

/** Accepte les 9 chiffres nationaux ou un numéro international avec espaces. */
export function normaliserTelephoneSenegal(valeur: string) {
  const chiffres = valeur.replace(/\D/g, '');
  if (chiffres.startsWith('221') && chiffres.length === 12) return `+${chiffres}`;
  if (chiffres.length === 9) return `+221${chiffres}`;
  return valeur.trim();
}
