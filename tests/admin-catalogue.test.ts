import { describe, expect, it } from 'vitest';

import {
  droitsProduit,
  filtrerSelonDroits,
  produitSchema,
  publicationPossible,
} from '@/features/admin/produit';
import { ingredientsSansDoublon, platSchema } from '@/features/admin/plat';
import { slugifier } from '@/lib/slug';

const fiche = {
  name: 'Riz brisé parfumé',
  slug: 'riz-brise-parfume',
  universe: 'MARCHE' as const,
  categoryId: 'cat-1',
  price: 1500,
  saleUnit: 'kg',
  stock: 40,
  isLocal: true,
  isFeatured: false,
  isActive: true,
  status: 'PUBLIE' as const,
  seasonMonths: [],
  images: ['https://exemple.sn/riz.jpg'],
};

describe('produitSchema', () => {
  it('accepte une fiche complète', () => {
    expect(produitSchema.safeParse(fiche).success).toBe(true);
  });

  it('refuse un prix décimal : l’argent est entier', () => {
    expect(produitSchema.safeParse({ ...fiche, price: 1500.5 }).success).toBe(false);
  });

  it('refuse un slug à majuscules ou à espaces', () => {
    expect(produitSchema.safeParse({ ...fiche, slug: 'Riz Brisé' }).success).toBe(false);
    expect(produitSchema.safeParse({ ...fiche, slug: 'riz--brise' }).success).toBe(false);
  });

  it('refuse une image qui n’est pas en https', () => {
    expect(produitSchema.safeParse({ ...fiche, images: ['http://exemple.sn/a.jpg'] }).success).toBe(
      false,
    );
    expect(produitSchema.safeParse({ ...fiche, images: ['javascript:alert(1)'] }).success).toBe(
      false,
    );
  });

  it('refuse un stock négatif et un mois de saison hors bornes', () => {
    expect(produitSchema.safeParse({ ...fiche, stock: -1 }).success).toBe(false);
    expect(produitSchema.safeParse({ ...fiche, seasonMonths: [0] }).success).toBe(false);
    expect(produitSchema.safeParse({ ...fiche, seasonMonths: [13] }).success).toBe(false);
  });
});

describe('droits sur une fiche', () => {
  it('réserve prix et publication à la gestion', () => {
    expect(droitsProduit(['AGENT'])).toEqual({ peutFixerPrix: false, peutPublier: false });
    expect(droitsProduit(['GESTIONNAIRE'])).toEqual({ peutFixerPrix: true, peutPublier: true });
  });

  it('un agent ne change ni le prix ni le statut existants', () => {
    const saisie = produitSchema.parse({ ...fiche, price: 99, status: 'PUBLIE' });
    const filtre = filtrerSelonDroits(saisie, ['AGENT'], { price: 1500, status: 'BROUILLON' });
    expect(filtre.price).toBe(1500);
    expect(filtre.status).toBe('BROUILLON');
  });

  it('une création par un agent part en attente, à 0 FCFA', () => {
    const saisie = produitSchema.parse({ ...fiche, price: 99, status: 'PUBLIE' });
    const filtre = filtrerSelonDroits(saisie, ['AGENT']);
    expect(filtre.price).toBe(0);
    expect(filtre.status).toBe('EN_ATTENTE_VALIDATION');
  });

  it('un gestionnaire garde ce qu’il a saisi', () => {
    const saisie = produitSchema.parse(fiche);
    expect(filtrerSelonDroits(saisie, ['GESTIONNAIRE']).price).toBe(1500);
  });
});

describe('publicationPossible', () => {
  it('interdit de publier à 0 FCFA', () => {
    expect(publicationPossible('PUBLIE', 0)).toBe(false);
    expect(publicationPossible('PUBLIE', 1)).toBe(true);
  });

  it('laisse passer les autres statuts sans prix', () => {
    expect(publicationPossible('BROUILLON', 0)).toBe(true);
    expect(publicationPossible('EN_ATTENTE_VALIDATION', 0)).toBe(true);
  });
});

describe('platSchema', () => {
  const plat = {
    name: 'Thiéboudienne',
    slug: 'thieboudienne',
    prepMinutes: 90,
    budgetLevel: 'moyen' as const,
    tags: ['riz', 'poisson'],
    isActive: true,
    ingredients: [{ productId: 'p1', qtyPerPerson: 150, unit: 'g' as const, optional: false }],
  };

  it('accepte un plat avec un ingrédient', () => {
    expect(platSchema.safeParse(plat).success).toBe(true);
  });

  it('refuse un plat sans ingrédient', () => {
    expect(platSchema.safeParse({ ...plat, ingredients: [] }).success).toBe(false);
  });

  it('accepte une quantité décimale par personne', () => {
    const resultat = platSchema.safeParse({
      ...plat,
      ingredients: [{ productId: 'p1', qtyPerPerson: 0.5, unit: 'piece', optional: true }],
    });
    expect(resultat.success).toBe(true);
  });

  it('refuse une quantité nulle ou négative', () => {
    expect(
      platSchema.safeParse({
        ...plat,
        ingredients: [{ productId: 'p1', qtyPerPerson: 0, unit: 'g', optional: false }],
      }).success,
    ).toBe(false);
  });

  it('repère un produit en double', () => {
    expect(ingredientsSansDoublon([{ productId: 'p1' }, { productId: 'p1' }])).toBe(false);
    expect(ingredientsSansDoublon([{ productId: 'p1' }, { productId: 'p2' }])).toBe(true);
  });
});

describe('slugifier', () => {
  it('produit le même résultat pour les produits et les plats', () => {
    expect(slugifier('Thiéboudienne au poisson')).toBe('thieboudienne-au-poisson');
    expect(slugifier('  ')).toBe('element');
    expect(slugifier('Bœuf', 'plat')).toBe('boeuf');
  });
});
