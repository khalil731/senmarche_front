import { describe, expect, it } from 'vitest';

import fr from '@/messages/fr.json';
import wo from '@/messages/wo.json';

/**
 * Règle n° 5 de CLAUDE.md : tous les textes vivent dans les fichiers de
 * messages. `wo.json` doit donc avoir exactement les mêmes clés que `fr.json`,
 * sinon une clé manquante ne se voit qu'à l'écran, en wolof, chez un
 * utilisateur — c'est-à-dire trop tard.
 */
function clesAPlat(objet: unknown, prefixe = ''): string[] {
  if (typeof objet !== 'object' || objet === null) return [prefixe];

  return Object.entries(objet).flatMap(([cle, valeur]) =>
    clesAPlat(valeur, prefixe ? `${prefixe}.${cle}` : cle),
  );
}

describe('messages fr / wo', () => {
  const clesFr = clesAPlat(fr).sort();
  const clesWo = clesAPlat(wo).sort();

  it('ont exactement les mêmes clés', () => {
    expect(clesWo).toEqual(clesFr);
  });

  it("n'ont aucune valeur vide", () => {
    for (const [langue, messages] of [
      ['fr', fr],
      ['wo', wo],
    ] as const) {
      const vides = clesAPlat(messages).filter((cle) => {
        const valeur = cle
          .split('.')
          .reduce<unknown>(
            (noeud, segment) => (noeud as Record<string, unknown>)[segment],
            messages,
          );
        return typeof valeur !== 'string' || valeur.trim() === '';
      });
      expect(vides, `valeurs vides en ${langue}`).toEqual([]);
    }
  });

  it('gardent les mêmes variables dans chaque traduction', () => {
    const variables = (texte: string) => (texte.match(/\{(\w+)\}/g) ?? []).sort();
    const lire = (messages: unknown, cle: string) =>
      cle
        .split('.')
        .reduce<unknown>((noeud, segment) => (noeud as Record<string, unknown>)[segment], messages);

    for (const cle of clesFr) {
      const texteFr = lire(fr, cle);
      const texteWo = lire(wo, cle);
      if (typeof texteFr !== 'string' || typeof texteWo !== 'string') continue;
      expect(variables(texteWo), `variables de « ${cle} »`).toEqual(variables(texteFr));
    }
  });
});
