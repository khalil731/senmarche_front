import { describe, expect, it } from 'vitest';

import {
  ajouterLigne,
  definirQuantite,
  type LignePanier,
  nombreArticles,
  QUANTITE_MAX_PAR_LIGNE,
  quantiteDe,
  retirerLigne,
  totalLignes,
} from '@/features/panier/lignes';

const tomate: Omit<LignePanier, 'quantite'> = {
  produitId: 'p-tomate',
  slug: 'tomate-fraiche',
  nom: 'Tomate fraîche',
  unite: 'tas',
  prixUnitaire: 500,
};

const oignon: Omit<LignePanier, 'quantite'> = {
  produitId: 'p-oignon',
  slug: 'oignon',
  nom: 'Oignon',
  unite: 'kg',
  prixUnitaire: 750,
};

describe('ajouterLigne', () => {
  it('crée la ligne quand le produit est absent', () => {
    expect(ajouterLigne([], tomate)).toEqual([{ ...tomate, quantite: 1 }]);
  });

  it('incrémente la ligne existante au lieu de la dupliquer', () => {
    const lignes = ajouterLigne(ajouterLigne([], tomate), tomate, 2);

    expect(lignes).toHaveLength(1);
    expect(lignes[0].quantite).toBe(3);
  });

  it('ne modifie pas le tableau reçu', () => {
    const depart = ajouterLigne([], tomate);
    ajouterLigne(depart, oignon);

    expect(depart).toHaveLength(1);
  });

  it("garde le prix de la ligne d'origine quand le produit est rajouté", () => {
    // Le produit a été mis au panier à 400 FCFA en vente flash, puis rajouté
    // une fois la vente terminée, à 500 : la personne garde son prix flash.
    const lignes = ajouterLigne(ajouterLigne([], { ...tomate, prixUnitaire: 400 }), tomate);

    expect(lignes[0].prixUnitaire).toBe(400);
  });

  it('plafonne la quantité par ligne', () => {
    const lignes = ajouterLigne([], tomate, QUANTITE_MAX_PAR_LIGNE);

    expect(ajouterLigne(lignes, tomate, 5)[0].quantite).toBe(QUANTITE_MAX_PAR_LIGNE);
  });

  it('refuse un prix non entier (règle n° 1 : le FCFA est un Int)', () => {
    expect(() => ajouterLigne([], { ...tomate, prixUnitaire: 499.9 })).toThrow();
  });

  it('refuse une quantité nulle, négative ou fractionnaire', () => {
    expect(() => ajouterLigne([], tomate, 0)).toThrow();
    expect(() => ajouterLigne([], tomate, -1)).toThrow();
    expect(() => ajouterLigne([], tomate, 1.5)).toThrow();
  });
});

describe('definirQuantite', () => {
  it('fixe la quantité', () => {
    const lignes = definirQuantite(ajouterLigne([], tomate), 'p-tomate', 4);

    expect(lignes[0].quantite).toBe(4);
  });

  it('retire la ligne quand la quantité descend sous 1', () => {
    expect(definirQuantite(ajouterLigne([], tomate), 'p-tomate', 0)).toEqual([]);
  });

  it('plafonne la quantité', () => {
    const lignes = definirQuantite(ajouterLigne([], tomate), 'p-tomate', 500);

    expect(lignes[0].quantite).toBe(QUANTITE_MAX_PAR_LIGNE);
  });

  it('ignore un produit absent', () => {
    expect(definirQuantite(ajouterLigne([], tomate), 'inconnu', 3)).toHaveLength(1);
  });
});

describe('retirerLigne', () => {
  it('ne retire que la ligne visée', () => {
    const lignes = retirerLigne(ajouterLigne(ajouterLigne([], tomate), oignon), 'p-tomate');

    expect(lignes.map((ligne) => ligne.produitId)).toEqual(['p-oignon']);
  });
});

describe('nombreArticles', () => {
  it('compte les articles et non les lignes', () => {
    const lignes = ajouterLigne(ajouterLigne([], tomate, 3), oignon);

    expect(nombreArticles(lignes)).toBe(4);
  });

  it('vaut 0 sur un panier vide', () => {
    expect(nombreArticles([])).toBe(0);
  });
});

describe('totalLignes', () => {
  it('somme prix × quantité et reste entier', () => {
    const lignes = ajouterLigne(ajouterLigne([], tomate, 3), oignon, 2);

    // 3 × 500 + 2 × 750
    expect(totalLignes(lignes)).toBe(3000);
    expect(Number.isInteger(totalLignes(lignes))).toBe(true);
  });
});

describe('quantiteDe', () => {
  it('rend 0 pour un produit absent', () => {
    expect(quantiteDe([], 'p-tomate')).toBe(0);
  });

  it('rend la quantité de la ligne', () => {
    expect(quantiteDe(ajouterLigne([], tomate, 2), 'p-tomate')).toBe(2);
  });
});
