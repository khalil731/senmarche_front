import { describe, expect, it } from 'vitest';

import { estDeSaison, moisCourant } from '@/features/catalog/saison';

describe('moisCourant', () => {
  it("lit le mois à l'heure de Dakar", () => {
    // 31 décembre 23 h à Dakar (UTC+0) : une machine réglée sur Paris serait
    // déjà en janvier et ferait basculer la saison trop tôt.
    expect(moisCourant(new Date('2026-12-31T23:30:00.000Z'))).toBe(12);
    expect(moisCourant(new Date('2027-01-01T00:30:00.000Z'))).toBe(1);
  });
});

describe('estDeSaison', () => {
  const mangue = [5, 6, 7, 8];

  it('reconnaît un produit dans sa saison', () => {
    expect(estDeSaison(mangue, 6)).toBe(true);
  });

  it('refuse un produit hors saison', () => {
    expect(estDeSaison(mangue, 12)).toBe(false);
  });

  it("ne badge pas un produit disponible toute l'année", () => {
    // Liste vide = pas de saisonnalité déclarée. Badger l'oignon « de saison »
    // en permanence viderait le badge de son sens.
    expect(estDeSaison([], 6)).toBe(false);
  });
});
