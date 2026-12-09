import { describe, expect, it } from 'vitest';

import {
  MontantInvalideError,
  appliquerRemise,
  arrondiPiece,
  assertFcfa,
  formatFcfa,
  margeSenMarche,
  partPartenaire,
  prixPublicSuggere,
  remisePourcent,
} from '@/lib/money';

describe('assertFcfa', () => {
  it('accepte un entier', () => {
    expect(assertFcfa(1500)).toBe(1500);
  });

  it('refuse un montant à décimales (règle n° 1 de CLAUDE.md)', () => {
    expect(() => assertFcfa(1500.5)).toThrow(MontantInvalideError);
  });
});

describe('formatFcfa', () => {
  it('sépare les milliers par une espace insécable', () => {
    expect(formatFcfa(1500)).toBe('1 500 FCFA');
  });

  it('peut omettre la devise', () => {
    expect(formatFcfa(12500, { avecDevise: false })).toBe('12 500');
  });

  it('affiche les petits prix du marché sans séparateur', () => {
    expect(formatFcfa(100)).toBe('100 FCFA');
  });
});

describe('arrondiPiece', () => {
  it('arrondit au multiple de 5 FCFA supérieur', () => {
    expect(arrondiPiece(321)).toBe(325);
    expect(arrondiPiece(325)).toBe(325);
  });
});

describe('appliquerRemise', () => {
  it('applique un pourcentage et renvoie un entier', () => {
    expect(appliquerRemise(2000, 15)).toBe(1700);
    expect(Number.isInteger(appliquerRemise(333, 33))).toBe(true);
  });

  it('refuse un pourcentage hors bornes', () => {
    expect(() => appliquerRemise(2000, 120)).toThrow();
  });
});

describe('remisePourcent', () => {
  it('calcule la remise affichée sur un prix barré', () => {
    expect(remisePourcent(2000, 1500)).toBe(25);
  });

  it("arrondit vers le bas : on n'annonce pas plus que ce qu'on donne", () => {
    // 500 → 400 fait 20 % ; 500 → 401 fait 19,8 % et doit s'afficher « 19 % ».
    expect(remisePourcent(500, 401)).toBe(19);
  });

  it('ne montre aucune remise si le prix barré est incohérent', () => {
    expect(remisePourcent(1000, 1000)).toBe(0);
    expect(remisePourcent(1000, 1200)).toBe(0);
    expect(remisePourcent(0, 0)).toBe(0);
  });

  it('refuse un montant à décimales (règle n° 1 de CLAUDE.md)', () => {
    expect(() => remisePourcent(1000.5, 800)).toThrow(MontantInvalideError);
  });
});

// Modèle de dépôt-vente : docs/01_CAHIER_DES_CHARGES.md § 4 bis
describe('prixPublicSuggere', () => {
  it('ajoute la marge Sen Marché au prix de cession', () => {
    // Tas de tomates : la vendeuse veut 300 F, marge 10 % → 330 F
    expect(prixPublicSuggere(300, 10)).toBe(330);
  });

  it('arrondit au multiple de 5 FCFA (on ne rend pas la monnaie sur 1 F)', () => {
    expect(prixPublicSuggere(323, 8)).toBe(350);
  });

  it('renvoie le prix de cession si la marge est nulle', () => {
    expect(prixPublicSuggere(500, 0)).toBe(500);
  });

  it('refuse un taux de marge hors bornes', () => {
    expect(() => prixPublicSuggere(300, -1)).toThrow();
    expect(() => prixPublicSuggere(300, 101)).toThrow();
  });
});

describe('partPartenaire', () => {
  it('reverse le prix de cession × quantité', () => {
    expect(partPartenaire(300, 4)).toBe(1200);
  });

  it('ne dépend pas du prix public : la vendeuse touche ce qui était convenu', () => {
    const cession = 300;
    expect(partPartenaire(cession, 2)).toBe(600);
    // même reversement, que le prix public du jour soit 330 ou 400
    expect(margeSenMarche(330, cession, 2)).toBe(60);
    expect(margeSenMarche(400, cession, 2)).toBe(200);
  });

  it('refuse une quantité invalide', () => {
    expect(() => partPartenaire(300, -1)).toThrow();
    expect(() => partPartenaire(300, 1.5)).toThrow();
  });
});

describe('margeSenMarche', () => {
  it("vaut l'écart entre ce que paie le client et ce que touche le partenaire", () => {
    expect(margeSenMarche(330, 300, 3)).toBe(90);
  });

  it('peut être nulle (produit vendu au prix de cession)', () => {
    expect(margeSenMarche(300, 300, 5)).toBe(0);
  });
});
