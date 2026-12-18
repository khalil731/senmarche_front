/**
 * Accès de recette : se connecter sans SMS, sur quelques numéros choisis.
 *
 * Tant que le fournisseur SMS n'est pas branché (tâche 0.1), personne ne peut
 * recevoir de code et donc personne — pas même la commanditaire — ne peut
 * entrer dans la préproduction. `RECETTE_CODES` règle ce cas, **et lui seul** :
 *
 *   RECETTE_CODES="+221770000001=482915,+221770000002=903114"
 *
 * Pour un numéro listé, aucun SMS ne part : le code attendu est celui de la
 * variable. Le reste du contrôle ne change pas — expiration, nombre d'essais,
 * comptes bloqués, rôles relus en base. Un numéro absent de la liste suit le
 * parcours normal.
 *
 * La variable vit dans les secrets de l'hébergeur, jamais dans le dépôt. Elle
 * se retire dès que les vrais SMS partent (voir docs/11_RECETTE_ET_DEPLOIEMENT.md).
 */

const FORMAT_CODE = /^\d{6}$/;
const FORMAT_NUMERO = /^\+221\d{9}$/;

/** Lit `RECETTE_CODES` ; ignore toute entrée mal formée plutôt que d'échouer. */
export function codesRecette(source = process.env.RECETTE_CODES): ReadonlyMap<string, string> {
  const codes = new Map<string, string>();
  if (!source) return codes;
  for (const entree of source.split(',')) {
    const [numero, code] = entree.split('=').map((morceau) => morceau?.trim() ?? '');
    if (numero && code && FORMAT_NUMERO.test(numero) && FORMAT_CODE.test(code)) {
      codes.set(numero, code);
    }
  }
  return codes;
}

/** Code fixe de ce numéro s'il est un numéro de recette, sinon `null`. */
export function codeRecette(numero: string, source?: string): string | null {
  return codesRecette(source).get(numero) ?? null;
}
