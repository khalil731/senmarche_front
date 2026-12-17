import { describe, expect, it } from 'vitest';

import {
  LONGUEUR_MAX_COMMENTAIRE,
  avisSchema,
  commentaireNettoye,
  depotAutorise,
  etatDepotAvis,
  moyenneNotes,
} from '@/features/catalog/avis';

describe('etatDepotAvis', () => {
  it("ne propose rien à un visiteur, même s'il a l'air d'avoir acheté", () => {
    expect(etatDepotAvis({ connecte: false, aRecuLeProduit: true, aDejaDepose: false })).toBe(
      'anonyme',
    );
  });

  it("refuse l'avis d'un client à qui le produit n'a pas été livré", () => {
    expect(etatDepotAvis({ connecte: true, aRecuLeProduit: false, aDejaDepose: false })).toBe(
      'non-achete',
    );
  });

  it('ouvre le dépôt au client livré', () => {
    expect(etatDepotAvis({ connecte: true, aRecuLeProduit: true, aDejaDepose: false })).toBe(
      'ouvert',
    );
  });

  // Un avis déjà déposé reste modifiable même si la commande est, par exemple,
  // remboursée ensuite : on ne piège pas quelqu'un avec un avis qu'il ne peut
  // plus corriger.
  it('laisse corriger un avis déjà déposé', () => {
    expect(etatDepotAvis({ connecte: true, aRecuLeProduit: false, aDejaDepose: true })).toBe(
      'modifiable',
    );
  });
});

describe('depotAutorise', () => {
  it("n'autorise l'écriture que dans les états ouverts", () => {
    expect(depotAutorise('ouvert')).toBe(true);
    expect(depotAutorise('modifiable')).toBe(true);
    expect(depotAutorise('anonyme')).toBe(false);
    expect(depotAutorise('non-achete')).toBe(false);
  });
});

describe('avisSchema', () => {
  it('accepte une note seule, sans commentaire', () => {
    const resultat = avisSchema.safeParse({ productId: 'abc', rating: 4 });
    expect(resultat.success).toBe(true);
  });

  it('refuse une note hors de 1 à 5 ou non entière', () => {
    for (const rating of [0, 6, 2.5, -1]) {
      expect(avisSchema.safeParse({ productId: 'abc', rating }).success, `note ${rating}`).toBe(
        false,
      );
    }
  });

  it('refuse un identifiant de produit vide ou démesuré', () => {
    expect(avisSchema.safeParse({ productId: '', rating: 3 }).success).toBe(false);
    expect(avisSchema.safeParse({ productId: 'x'.repeat(41), rating: 3 }).success).toBe(false);
  });

  it('refuse un commentaire plus long que la limite', () => {
    const comment = 'a'.repeat(LONGUEUR_MAX_COMMENTAIRE + 1);
    expect(avisSchema.safeParse({ productId: 'abc', rating: 3, comment }).success).toBe(false);
  });
});

describe('commentaireNettoye', () => {
  it('rend null pour une absence de texte ou des espaces', () => {
    expect(commentaireNettoye(undefined)).toBeNull();
    expect(commentaireNettoye('   ')).toBeNull();
  });

  it('conserve le texte utile sans ses espaces de bord', () => {
    expect(commentaireNettoye('  Très frais  ')).toBe('Très frais');
  });
});

describe('moyenneNotes', () => {
  it('rend 0 sans aucun avis, pour afficher « pas encore noté »', () => {
    expect(moyenneNotes([])).toBe(0);
  });

  it('arrondit au dixième', () => {
    expect(moyenneNotes([5, 4, 4])).toBe(4.3);
    expect(moyenneNotes([5, 4])).toBe(4.5);
    expect(moyenneNotes([3])).toBe(3);
  });
});
