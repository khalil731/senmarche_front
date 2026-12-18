/**
 * Page où renvoyer quelqu'un après sa connexion (`?suite=/panier`).
 *
 * Seul un chemin interne est accepté : une adresse complète ou un chemin qui
 * commence par `//` ferait de la connexion un tremplin vers un autre site.
 * Le préfixe de langue est retiré, `redirect()` le remet.
 */
export function cheminDeSuite(brut: string | string[] | undefined): string | null {
  const valeur = Array.isArray(brut) ? brut[0] : brut;
  if (!valeur || valeur.length > 200) return null;
  if (!valeur.startsWith('/') || valeur.startsWith('//') || valeur.includes('\\')) return null;
  if (!/^\/[\w\-/.?=&%]*$/.test(valeur)) return null;
  const sansLangue = valeur.replace(/^\/(fr|en)(?=\/|$)/, '') || '/';
  if (sansLangue.startsWith('/connexion')) return null;
  return sansLangue;
}
