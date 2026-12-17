import { describe, expect, it } from 'vitest';

import {
  aliasPaydunya,
  doitReapprovisionner,
  demandeRemboursementSchema,
  montantAutorise,
  statutRemboursable,
} from '@/features/paiement/remboursement';

describe('statutRemboursable', () => {
  it('accepte une commande payée ou déjà livrée', () => {
    for (const statut of ['PAYEE', 'EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE']) {
      expect(statutRemboursable(statut)).toBe(true);
    }
  });

  it('refuse une commande non payée, annulée ou déjà remboursée', () => {
    for (const statut of ['EN_ATTENTE_PAIEMENT', 'ANNULEE', 'REMBOURSEE']) {
      expect(statutRemboursable(statut)).toBe(false);
    }
  });
});

describe('doitReapprovisionner', () => {
  it('rend le stock tant que la marchandise n’est pas partie', () => {
    expect(doitReapprovisionner('PAYEE')).toBe(true);
    expect(doitReapprovisionner('EN_PREPARATION')).toBe(true);
  });

  it('ne le rend pas une fois en livraison ou livrée', () => {
    expect(doitReapprovisionner('EN_LIVRAISON')).toBe(false);
    expect(doitReapprovisionner('LIVREE')).toBe(false);
  });
});

describe('montantAutorise', () => {
  it('rembourse par défaut la totalité du paiement', () => {
    expect(montantAutorise('WAVE', 12_500)).toEqual({ ok: true, montant: 12_500 });
  });

  it('refuse un remboursement partiel chez Wave, qui ne sait pas le faire', () => {
    expect(montantAutorise('WAVE', 12_500, 5_000)).toEqual({
      ok: false,
      raison: 'partiel-impossible',
    });
  });

  it('accepte un partiel sur un déboursement Orange Money', () => {
    expect(montantAutorise('ORANGE_MONEY', 12_500, 5_000)).toEqual({ ok: true, montant: 5_000 });
  });

  it('refuse plus que le montant payé', () => {
    expect(montantAutorise('ORANGE_MONEY', 12_500, 12_501).ok).toBe(false);
  });

  it('refuse zéro, négatif et décimal', () => {
    expect(montantAutorise('ORANGE_MONEY', 12_500, 0).ok).toBe(false);
    expect(montantAutorise('ORANGE_MONEY', 12_500, -500).ok).toBe(false);
    expect(montantAutorise('ORANGE_MONEY', 12_500, 1_000.5).ok).toBe(false);
  });
});

describe('aliasPaydunya', () => {
  it('retire l’indicatif et garde les neuf chiffres', () => {
    expect(aliasPaydunya('+221771234567')).toBe('771234567');
    expect(aliasPaydunya('221 77 123 45 67')).toBe('771234567');
    expect(aliasPaydunya('77 123 45 67')).toBe('771234567');
  });

  it('refuse un numéro vide, incomplet ou étranger', () => {
    expect(aliasPaydunya(null)).toBeNull();
    expect(aliasPaydunya('')).toBeNull();
    expect(aliasPaydunya('7712345')).toBeNull();
    expect(aliasPaydunya('+33612345678')).toBeNull();
  });
});

describe('demandeRemboursementSchema', () => {
  it('exige un motif lisible', () => {
    expect(demandeRemboursementSchema.safeParse({ orderId: 'abc', motif: 'ok' }).success).toBe(
      false,
    );
    const resultat = demandeRemboursementSchema.safeParse({
      orderId: 'abc',
      motif: '  Produit indisponible  ',
    });
    expect(resultat.success && resultat.data.motif).toBe('Produit indisponible');
  });

  it('refuse un motif trop long', () => {
    expect(
      demandeRemboursementSchema.safeParse({ orderId: 'abc', motif: 'x'.repeat(301) }).success,
    ).toBe(false);
  });
});
