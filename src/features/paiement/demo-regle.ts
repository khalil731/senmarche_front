/**
 * Le paiement de démonstration est-il ouvert ? Uniquement si la variable
 * `PAIEMENT_DEMO` vaut exactement « 1 » (voir `features/paiement/demo.ts`).
 * Fichier sans `'use server'` : il est lu par des pages, pas appelé du navigateur.
 */
export function paiementDemoActif(source = process.env.PAIEMENT_DEMO): boolean {
  return source === '1';
}
