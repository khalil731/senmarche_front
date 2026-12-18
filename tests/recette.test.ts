import { describe, expect, it } from 'vitest';

import { codeRecette, codesRecette } from '@/features/auth/recette';
import { cheminDeSuite } from '@/features/auth/suite';
import { paiementDemoActif } from '@/features/paiement/demo-regle';

describe('codes de recette (connexion sans SMS)', () => {
  it('ne donne aucun code sans variable', () => {
    expect(codesRecette('').size).toBe(0);
    expect(codeRecette('+221770000001', '')).toBeNull();
  });

  it('lit les paires numéro=code et ignore les entrées mal formées', () => {
    const source = '+221770000001=482915, +221770000002 = 903114,221770000003=111111,+221770000004=12345,bidon';
    const codes = codesRecette(source);
    expect(codes.size).toBe(2);
    expect(codeRecette('+221770000001', source)).toBe('482915');
    expect(codeRecette('+221770000002', source)).toBe('903114');
    // sans « + », code à 5 chiffres : refusés
    expect(codeRecette('221770000003', source)).toBeNull();
    expect(codeRecette('+221770000004', source)).toBeNull();
  });

  it("n'ouvre rien pour un numéro absent de la liste", () => {
    expect(codeRecette('+221779999999', '+221770000001=482915')).toBeNull();
  });
});

describe('page de retour après connexion', () => {
  it('garde un chemin interne et retire la langue', () => {
    expect(cheminDeSuite('/panier')).toBe('/panier');
    expect(cheminDeSuite('/fr/panier')).toBe('/panier');
    expect(cheminDeSuite('/en')).toBe('/');
    expect(cheminDeSuite(['/compte?suite=panier'])).toBe('/compte?suite=panier');
  });

  it('refuse tout ce qui pourrait sortir du site', () => {
    for (const valeur of ['//exemple.com', 'https://exemple.com', '/\\exemple.com', 'panier', '/a b', '/<script>']) {
      expect(cheminDeSuite(valeur), valeur).toBeNull();
    }
    expect(cheminDeSuite(undefined)).toBeNull();
    expect(cheminDeSuite('/' + 'a'.repeat(250))).toBeNull();
  });

  it('ne renvoie jamais vers la page de connexion elle-même', () => {
    expect(cheminDeSuite('/connexion')).toBeNull();
    expect(cheminDeSuite('/fr/connexion?suite=/panier')).toBeNull();
  });
});

describe('paiement de démonstration', () => {
  it("n'est ouvert que si PAIEMENT_DEMO vaut exactement 1", () => {
    expect(paiementDemoActif('1')).toBe(true);
    for (const valeur of [undefined, '', '0', 'true', ' 1', 'oui']) {
      expect(paiementDemoActif(valeur), String(valeur)).toBe(false);
    }
  });
});
