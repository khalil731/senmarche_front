import { describe, expect, it } from 'vitest';

import {
  PARTENAIRE_CHAMPS_PUBLICS,
  estProduitPublic,
  publicPartnerWhere,
  publicProductWhere,
} from '@/features/catalog/visibility';

describe('publicProductWhere', () => {
  it('exige une fiche publiée et active', () => {
    const where = publicProductWhere();
    expect(where.status).toBe('PUBLIE');
    expect(where.isActive).toBe(true);
  });

  it('accepte le catalogue Sen Marché et les partenaires validés, eux seuls', () => {
    expect(publicProductWhere().OR).toEqual([
      { partnerId: null },
      { partner: { status: 'VALIDE' } },
    ]);
  });
});

describe('publicPartnerWhere', () => {
  it('ne laisse passer que les dossiers validés', () => {
    expect(publicPartnerWhere()).toEqual({ status: 'VALIDE' });
  });
});

describe('estProduitPublic', () => {
  const publie = { status: 'PUBLIE', isActive: true };

  it('montre un produit du catalogue Sen Marché (sans partenaire)', () => {
    expect(estProduitPublic({ ...publie, partner: null })).toBe(true);
  });

  it("montre le produit d'un partenaire validé", () => {
    expect(estProduitPublic({ ...publie, partner: { status: 'VALIDE' } })).toBe(true);
  });

  // Le cas que le seed produit vraiment : fiches publiées, dossier en instruction.
  it("cache le produit d'un partenaire encore en instruction", () => {
    expect(estProduitPublic({ ...publie, partner: { status: 'EN_ATTENTE_VALIDATION' } })).toBe(
      false,
    );
  });

  it("cache le produit d'un partenaire suspendu, même si la fiche est publiée", () => {
    expect(estProduitPublic({ ...publie, partner: { status: 'SUSPENDU' } })).toBe(false);
  });

  it('cache une fiche non publiée ou désactivée', () => {
    expect(estProduitPublic({ status: 'EN_ATTENTE_VALIDATION', isActive: true })).toBe(false);
    expect(estProduitPublic({ status: 'PUBLIE', isActive: false })).toBe(false);
  });
});

describe('PARTENAIRE_CHAMPS_PUBLICS', () => {
  it("n'expose aucune coordonnée ni donnée commerciale du partenaire", () => {
    const interdits = [
      'phone',
      'payoutPhone',
      'payoutProvider',
      'contactName',
      'marginRate',
      'reliability',
      'reviewNote',
      'gieNumber',
    ];
    const exposes = Object.keys(PARTENAIRE_CHAMPS_PUBLICS);
    expect(interdits.filter((champ) => exposes.includes(champ))).toEqual([]);
  });

  it('expose ce qu\'il faut pour le badge et la page partenaire', () => {
    expect(Object.keys(PARTENAIRE_CHAMPS_PUBLICS)).toEqual(
      expect.arrayContaining(['slug', 'name', 'type', 'market', 'story', 'photo']),
    );
  });
});
