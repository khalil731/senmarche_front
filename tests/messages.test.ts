import { describe, expect, it } from 'vitest';

import fr from '@/messages/fr.json';
import en from '@/messages/en.json';

/**
 * Règle n° 5 de CLAUDE.md : tous les textes vivent dans les fichiers de
 * messages. `en.json` doit donc avoir exactement les mêmes clés que `fr.json`,
 * sinon une clé manquante ne se voit qu'à l'écran, en anglais, chez un
 * utilisateur — c'est-à-dire trop tard.
 */
function clesAPlat(objet: unknown, prefixe = ''): string[] {
  if (typeof objet !== 'object' || objet === null) return [prefixe];

  return Object.entries(objet).flatMap(([cle, valeur]) =>
    clesAPlat(valeur, prefixe ? `${prefixe}.${cle}` : cle),
  );
}

describe('messages fr / en', () => {
  const clesFr = clesAPlat(fr).sort();
  const clesEn = clesAPlat(en).sort();

  it('ont exactement les mêmes clés', () => {
    expect(clesEn).toEqual(clesFr);
  });

  it("n'ont aucune valeur vide", () => {
    for (const [langue, messages] of [
      ['fr', fr],
      ['en', en],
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
      const texteEn = lire(en, cle);
      if (typeof texteFr !== 'string' || typeof texteEn !== 'string') continue;
      expect(variables(texteEn), `variables de « ${cle} »`).toEqual(variables(texteFr));
    }
  });
});
