import { describe, expect, it } from 'vitest';

import fr from '@/messages/fr.json';
import {
  estLienActif,
  liensPiedDePage,
  navigationPrincipale,
  universDepuisChemin,
} from '@/features/navigation/liens';

describe('navigationPrincipale', () => {
  // Design system § 6 : cinq icônes fixes, c'est le repère de qui lit peu.
  it('a exactement cinq entrées', () => {
    expect(navigationPrincipale).toHaveLength(5);
  });

  it('ne contient aucun doublon de destination', () => {
    const hrefs = navigationPrincipale.map((lien) => lien.href);
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('porte une clé de traduction et une icône pour chaque entrée', () => {
    for (const lien of navigationPrincipale) {
      expect(lien.cle).toBeTruthy();
      expect(lien.icone).toBeTruthy();
    }
  });
});

describe('universDepuisChemin', () => {
  it('passe en Beauté dans la section Beauté et ses sous-pages', () => {
    expect(universDepuisChemin('/beaute')).toBe('beaute');
    expect(universDepuisChemin('/beaute/soins-visage')).toBe('beaute');
  });

  it('reste en Marché partout ailleurs', () => {
    for (const chemin of ['/', '/marche', '/je-cuisine', '/panier', '/compte']) {
      expect(universDepuisChemin(chemin)).toBe('marche');
    }
  });

  // Piège classique : un slug qui commence par les mêmes lettres.
  it("ne confond pas un produit nommé « beaute-... » avec l'univers Beauté", () => {
    expect(universDepuisChemin('/produit/beaute-karite')).toBe('marche');
    expect(universDepuisChemin('/beautemachin')).toBe('marche');
  });
});

describe('estLienActif', () => {
  it("n'active l'accueil que sur l'accueil", () => {
    expect(estLienActif('/', '/')).toBe(true);
    expect(estLienActif('/', '/marche')).toBe(false);
  });

  it('active une section sur ses sous-pages', () => {
    expect(estLienActif('/marche', '/marche')).toBe(true);
    expect(estLienActif('/marche', '/marche/fruits-legumes')).toBe(true);
  });

  it('ne confond pas deux sections au préfixe commun', () => {
    expect(estLienActif('/marche', '/marchepied')).toBe(false);
  });
});

describe('liensPiedDePage', () => {
  // L'inscription d'un partenaire part du pied de page (cahier des charges § 4 bis).
  it('expose « Devenir partenaire »', () => {
    expect(liensPiedDePage.map((lien) => lien.href)).toContain('/devenir-partenaire');
  });

  // Tâche 1.9 : les pages contractuelles doivent être atteignables depuis
  // n'importe quelle page, remboursement compris.
  it('mène à toutes les pages légales', () => {
    const hrefs = liensPiedDePage.map((lien) => lien.href);
    for (const page of ['/cgv', '/confidentialite', '/livraison', '/remboursement', '/aide']) {
      expect(hrefs, `lien ${page}`).toContain(page);
    }
  });

  /**
   * Un lien dont la clé n'existe pas dans les messages s'affiche en brut à
   * l'écran : le pied de page est rendu sur toutes les pages, donc l'erreur se
   * verrait partout à la fois.
   */
  it('porte une clé traduite pour chaque entrée', () => {
    for (const lien of liensPiedDePage) {
      expect(Object.keys(fr.piedDePage), `clé ${lien.cle}`).toContain(lien.cle);
    }
  });
});
