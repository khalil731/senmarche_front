/**
 * Identifiant d'URL à partir d'un nom libre.
 *
 * Une seule implémentation pour tout le projet : les slugs des partenaires, des
 * produits et des plats doivent se ressembler, et surtout rester stables. Les
 * accents et les ligatures sautent, le reste devient des tirets.
 */
export function slugifier(nom: string, repli = 'element', longueurMax = 60): string {
  const base = nom
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/œ/gi, 'oe')
    .replace(/æ/gi, 'ae')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, longueurMax)
    .replace(/-+$/g, '');
  return base || repli;
}
