import { describe, expect, it } from 'vitest';

import {
  LONGUEUR_MAX_REQUETE,
  SYNONYMES,
  libelleSynonyme,
  normaliser,
  termesRecherche,
} from '@/features/search/synonymes';

describe('normaliser', () => {
  it('efface accents, majuscules et apostrophes', () => {
    expect(normaliser('Ceebu Jën')).toBe('ceebu jen');
    expect(normaliser("Pâte d'arachide")).toBe('pate d arachide');
    expect(normaliser('ñebbe')).toBe('nebbe');
  });

  it('réduit les espaces et la ponctuation', () => {
    expect(normaliser('  riz,   au   poisson ! ')).toBe('riz au poisson');
  });
});

describe('table des synonymes', () => {
  /**
   * L'invariant du fichier : la clé est cherchée sous sa forme normalisée. Une
   * clé accentuée ou en majuscules ne serait jamais trouvée — le synonyme
   * existerait dans le code sans exister à l'usage.
   */
  it('a toutes ses clés déjà normalisées', () => {
    const mauvaises = Object.keys(SYNONYMES).filter((cle) => normaliser(cle) !== cle);
    expect(mauvaises).toEqual([]);
  });

  it('ne renvoie jamais une liste vide', () => {
    const vides = Object.entries(SYNONYMES)
      .filter(([, termes]) => termes.length === 0)
      .map(([cle]) => cle);
    expect(vides).toEqual([]);
  });

  it('ne se renvoie jamais sur elle-même', () => {
    const boucles = Object.entries(SYNONYMES)
      .filter(([cle, termes]) => termes.some((terme) => normaliser(terme) === cle))
      .map(([cle]) => cle);
    expect(boucles).toEqual([]);
  });
});

describe('termesRecherche', () => {
  it('garde la requête telle quelle quand aucun synonyme ne la connaît', () => {
    expect(termesRecherche('tomate')).toEqual(['tomate']);
  });

  it('ajoute les synonymes des graphies courantes', () => {
    expect(termesRecherche('Thieboudienne')).toEqual(['Thieboudienne', 'ceebu jën', 'riz']);
    expect(termesRecherche('yapp')).toEqual(['yapp', 'viande']);
  });

  it('trouve le synonyme malgré les accents et la casse', () => {
    expect(termesRecherche('Nébéday')).toEqual(['Nébéday', 'moringa']);
  });

  /**
   * Le mot seul, sans « dieune », et ses graphies à un seul n. Aucune ne
   * ressemble à « ceebu jen » ni à « riz au poisson » pour le trigramme : sans
   * synonyme, « tiebou » ne ramenait rien et « thiebou » ramenait Thiou et
   * Thiéré. Mesuré sur la base le 17 déc. 2026.
   */
  it('connaît les graphies courtes et accentuées du ceebu jën', () => {
    for (const graphie of ['tiebou', 'thiebou', 'ceebu', 'chebou']) {
      expect(termesRecherche(graphie)).toContain('riz');
    }
    for (const graphie of ['thiéboudiène', 'Thieboudiene', 'tieboudiene']) {
      expect(termesRecherche(graphie)).toContain('ceebu jën');
    }
  });

  it('tronque une requête démesurée et ne rend jamais de terme vide', () => {
    const termes = termesRecherche('a'.repeat(LONGUEUR_MAX_REQUETE + 50));
    expect(termes).toHaveLength(1);
    expect(termes[0]).toHaveLength(LONGUEUR_MAX_REQUETE);
    expect(termesRecherche('   ')).toEqual([]);
  });
});

describe('libelleSynonyme', () => {
  it('annonce le mot du catalogue derrière la graphie tapée', () => {
    expect(libelleSynonyme('tiebou dieune')).toBe('ceebu jën');
    expect(libelleSynonyme('ganaar')).toBe('poulet');
  });

  it('ne dit rien quand la requête est déjà le bon mot', () => {
    expect(libelleSynonyme('poulet')).toBeNull();
  });
});
