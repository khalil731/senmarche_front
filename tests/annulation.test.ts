import { describe, expect, it } from 'vitest';

import {
  DELAI_ANNULATION_MINUTES,
  annulationClientPossible,
  fenetreAnnulation,
} from '@/features/commandes/annulation';

const paiement = new Date('2026-12-16T10:00:00Z');

describe('fenetreAnnulation', () => {
  it('reste ouverte pendant dix minutes', () => {
    const fenetre = fenetreAnnulation(paiement, new Date('2026-12-16T10:09:30Z'));
    expect(fenetre.ouverte).toBe(true);
    expect(fenetre.secondesRestantes).toBe(30);
  });

  it('se ferme à la dixième minute', () => {
    const fenetre = fenetreAnnulation(paiement, new Date('2026-12-16T10:10:00Z'));
    expect(fenetre.ouverte).toBe(false);
    expect(fenetre.secondesRestantes).toBe(0);
  });

  it('ne rend jamais de secondes négatives', () => {
    expect(fenetreAnnulation(paiement, new Date('2026-12-16T12:00:00Z')).secondesRestantes).toBe(0);
  });

  it('accepte une date ISO comme le ferait la base', () => {
    const fenetre = fenetreAnnulation(paiement.toISOString(), new Date('2026-12-16T10:05:00Z'));
    expect(fenetre.ouverte).toBe(true);
    expect(fenetre.secondesRestantes).toBe(5 * 60);
  });

  it('se ferme faute de date de paiement', () => {
    expect(fenetreAnnulation(null).ouverte).toBe(false);
    expect(fenetreAnnulation(undefined).ouverte).toBe(false);
    expect(fenetreAnnulation('pas une date').ouverte).toBe(false);
  });

  it('annonce l’heure de fermeture', () => {
    const fenetre = fenetreAnnulation(paiement, new Date('2026-12-16T10:01:00Z'));
    expect(fenetre.fermeA?.toISOString()).toBe('2026-12-16T10:10:00.000Z');
    expect(DELAI_ANNULATION_MINUTES).toBe(10);
  });
});

describe('annulationClientPossible', () => {
  it('n’est possible que sur une commande payée', () => {
    const tot = new Date('2026-12-16T10:01:00Z');
    expect(annulationClientPossible('PAYEE', paiement, tot)).toBe(true);
    for (const statut of ['EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE', 'ANNULEE', 'REMBOURSEE']) {
      expect(annulationClientPossible(statut, paiement, tot)).toBe(false);
    }
  });

  it('refuse une fois le délai passé, même sur une commande payée', () => {
    expect(annulationClientPossible('PAYEE', paiement, new Date('2026-12-16T10:11:00Z'))).toBe(
      false,
    );
  });
});
