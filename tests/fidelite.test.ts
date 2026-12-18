import { describe, expect, it } from 'vitest';

import { fidelite } from '@/config/site';
import {
  niveauPour,
  pointsConsommes,
  pointsGagnes,
  pointsMaximumUtilisables,
  prochainNiveau,
  reductionPourPoints,
  utilisationPointsValide,
} from '@/features/fidelite/bareme';
import { evaluerCodePromo, normaliserCodePromo } from '@/features/promos/code';

describe('pointsGagnes', () => {
  it('compte une tranche de 100 FCFA par point', () => {
    expect(pointsGagnes(1_500)).toBe(15);
    expect(pointsGagnes(1_599)).toBe(15);
  });

  it('ne donne rien sur un panier vide ou négatif', () => {
    expect(pointsGagnes(0)).toBe(0);
    expect(pointsGagnes(-200)).toBe(0);
  });

  it('suit la configuration plutôt qu’une valeur en dur', () => {
    expect(pointsGagnes(fidelite.fcfaParPoint)).toBe(1);
  });
});

describe('niveaux', () => {
  it('place chaque palier au bon seuil', () => {
    expect(niveauPour(0)).toBe('BRONZE');
    expect(niveauPour(1_999)).toBe('BRONZE');
    expect(niveauPour(2_000)).toBe('ARGENT');
    expect(niveauPour(6_000)).toBe('OR');
    expect(niveauPour(15_000)).toBe('DIAMANT');
    expect(niveauPour(999_999)).toBe('DIAMANT');
  });

  it('annonce le palier suivant, et rien au sommet', () => {
    expect(prochainNiveau(0)).toEqual({ niveau: 'ARGENT', manquants: 2_000 });
    expect(prochainNiveau(15_000)).toBeNull();
  });
});

describe('conversion en réduction', () => {
  it('convertit par tranches entières', () => {
    expect(reductionPourPoints(100)).toBe(200);
    expect(reductionPourPoints(150)).toBe(200);
    expect(reductionPourPoints(250)).toBe(400);
    expect(reductionPourPoints(99)).toBe(0);
  });

  it('ne débite que les points réellement convertis', () => {
    expect(pointsConsommes(150)).toBe(100);
    expect(pointsConsommes(99)).toBe(0);
  });
});

describe('pointsMaximumUtilisables', () => {
  it('se borne au solde', () => {
    expect(pointsMaximumUtilisables(250, 10_000, 1_000)).toBe(200);
  });

  it('se borne au panier et laisse au moins 1 FCFA à payer', () => {
    expect(pointsMaximumUtilisables(10_000, 1_000, 0)).toBe(400);
    expect(pointsMaximumUtilisables(10_000, 400, 0)).toBe(100);
  });

  it('ne rend rien sans solde ni panier', () => {
    expect(pointsMaximumUtilisables(0, 5_000, 500)).toBe(0);
    expect(pointsMaximumUtilisables(500, 0, 500)).toBe(0);
  });
});

describe('utilisationPointsValide', () => {
  it('accepte zéro et une tranche entière dans les limites', () => {
    expect(utilisationPointsValide(0, 0, 5_000, 500)).toBe(true);
    expect(utilisationPointsValide(100, 100, 5_000, 500)).toBe(true);
  });

  it('refuse une valeur hors tranche, négative ou au-delà du solde', () => {
    expect(utilisationPointsValide(150, 500, 5_000, 500)).toBe(false);
    expect(utilisationPointsValide(-100, 500, 5_000, 500)).toBe(false);
    expect(utilisationPointsValide(600, 500, 50_000, 500)).toBe(false);
  });
});

describe('evaluerCodePromo', () => {
  const base = {
    code: 'TERANGA10',
    percentOff: 10,
    amountOff: null,
    minOrder: 2_000,
    maxUses: 100,
    usedCount: 3,
    tierOnly: null,
    userId: null,
    startsAt: new Date('2026-12-01T00:00:00Z'),
    endsAt: new Date('2026-12-31T23:59:59Z'),
    active: true,
  };
  const contexte = {
    subtotal: 10_000,
    userId: 'u1',
    niveau: 'BRONZE',
    maintenant: new Date('2026-12-16T10:00:00Z'),
  };

  it('applique un pourcentage en entier', () => {
    expect(evaluerCodePromo(base, contexte)).toEqual({ ok: true, reduction: 1_000 });
  });

  it('refuse un code inconnu, inactif ou hors période', () => {
    expect(evaluerCodePromo(null, contexte)).toEqual({ ok: false, raison: 'inconnu' });
    expect(evaluerCodePromo({ ...base, active: false }, contexte)).toEqual({
      ok: false,
      raison: 'inactif',
    });
    expect(
      evaluerCodePromo(base, { ...contexte, maintenant: new Date('2027-01-05T00:00:00Z') }),
    ).toEqual({ ok: false, raison: 'expire' });
  });

  it('refuse un code épuisé ou sous le minimum', () => {
    expect(evaluerCodePromo({ ...base, usedCount: 100 }, contexte)).toEqual({
      ok: false,
      raison: 'epuise',
    });
    expect(evaluerCodePromo(base, { ...contexte, subtotal: 1_500 })).toEqual({
      ok: false,
      raison: 'minimum',
    });
  });

  it('respecte un code réservé à un niveau ou à un client', () => {
    expect(evaluerCodePromo({ ...base, tierOnly: 'OR' }, contexte)).toEqual({
      ok: false,
      raison: 'reserve-niveau',
    });
    expect(evaluerCodePromo({ ...base, userId: 'u2' }, contexte)).toEqual({
      ok: false,
      raison: 'reserve-client',
    });
  });

  it('ne dépasse jamais le sous-total', () => {
    const resultat = evaluerCodePromo(
      { ...base, percentOff: null, amountOff: 50_000 },
      { ...contexte, subtotal: 3_000 },
    );
    expect(resultat).toEqual({ ok: true, reduction: 3_000 });
  });

  it('normalise un code tapé à la main', () => {
    expect(normaliserCodePromo(' teranga 10 ')).toBe('TERANGA10');
  });
});
