import { describe, expect, it } from 'vitest';

import { badgesProduit, prixVignette } from '@/features/catalog/badges';

describe('prixVignette', () => {
  it('affiche le prix public quand il n’y a aucune promotion', () => {
    expect(prixVignette({ price: 1500 })).toEqual({
      prixAffiche: 1500,
      prixBarre: null,
      remise: 0,
    });
  });

  it('barre le compareAt de la fiche', () => {
    expect(prixVignette({ price: 1500, compareAt: 2000 })).toEqual({
      prixAffiche: 1500,
      prixBarre: 2000,
      remise: 25,
    });
  });

  it('fait gagner la vente flash sur le compareAt', () => {
    const prix = prixVignette({ price: 1500, compareAt: 2000, prixFlash: 1000 });

    expect(prix.prixAffiche).toBe(1000);
    // C'est bien le prix public qui est barré, pas l'ancien prix barré.
    expect(prix.prixBarre).toBe(1500);
    expect(prix.remise).toBe(33);
  });

  it('refuse de barrer un compareAt incohérent (saisie fautive en admin)', () => {
    for (const compareAt of [1500, 1200, 0]) {
      const prix = prixVignette({ price: 1500, compareAt });

      expect(prix.prixBarre, `compareAt = ${compareAt}`).toBeNull();
      expect(prix.remise).toBe(0);
    }
  });

  it('traite compareAt null comme absent', () => {
    expect(prixVignette({ price: 800, compareAt: null }).prixBarre).toBeNull();
  });
});

describe('badgesProduit', () => {
  const horsSaison = { isLocal: false, seasonMonths: [] as number[] };

  it('ne met aucun badge sur un produit importé, non saisonnier, sans promo', () => {
    expect(badgesProduit(horsSaison, { remise: 0 })).toEqual([]);
  });

  it('met « local » sur un produit local', () => {
    expect(badgesProduit({ ...horsSaison, isLocal: true }, { remise: 0 })).toEqual(['local']);
  });

  it('met « deSaison » seulement pendant les mois déclarés', () => {
    const mangue = { isLocal: false, seasonMonths: [5, 6, 7] };

    expect(badgesProduit(mangue, { remise: 0 }, 6)).toEqual(['deSaison']);
    expect(badgesProduit(mangue, { remise: 0 }, 11)).toEqual([]);
  });

  it('ne met pas « deSaison » sur un produit disponible toute l’année', () => {
    // Une liste de mois vide veut dire « toute l'année » : le badge perdrait
    // son sens à force d'être partout.
    expect(badgesProduit({ isLocal: false, seasonMonths: [] }, { remise: 0 }, 6)).toEqual([]);
  });

  it('met « promo » dès qu’il y a une remise à annoncer', () => {
    expect(badgesProduit(horsSaison, { remise: 25 })).toEqual(['promo']);
    expect(badgesProduit(horsSaison, { remise: 0 })).toEqual([]);
  });

  it('garde l’ordre d’affichage local → deSaison → promo', () => {
    const badges = badgesProduit({ isLocal: true, seasonMonths: [6] }, { remise: 10 }, 6);

    expect(badges).toEqual(['local', 'deSaison', 'promo']);
  });
});
