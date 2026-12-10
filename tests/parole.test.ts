import { describe, expect, it } from 'vitest';

import { choisirSourceParole, LANGUE_SYNTHESE } from '@/features/a11y/parole';

describe('choisirSourceParole', () => {
  it('préfère toujours l’audio wolof enregistré', () => {
    expect(
      choisirSourceParole({
        audioUrl: '/audio/wo/tamaate.mp3',
        texte: 'Tomate fraîche',
        syntheseDisponible: true,
      }),
    ).toEqual({ type: 'audio', url: '/audio/wo/tamaate.mp3' });
  });

  it('retombe sur la synthèse française sans enregistrement', () => {
    expect(
      choisirSourceParole({ audioUrl: null, texte: 'Tomate fraîche', syntheseDisponible: true }),
    ).toEqual({ type: 'synthese', texte: 'Tomate fraîche', langue: LANGUE_SYNTHESE });
  });

  it('coupe les espaces autour du texte prononcé', () => {
    const source = choisirSourceParole({
      texte: '  Oignon  ',
      syntheseDisponible: true,
    });

    expect(source).toEqual({ type: 'synthese', texte: 'Oignon', langue: LANGUE_SYNTHESE });
  });

  it('ne propose rien quand le téléphone n’a pas de voix', () => {
    expect(
      choisirSourceParole({ audioUrl: null, texte: 'Oignon', syntheseDisponible: false }),
    ).toEqual({ type: 'aucune' });
  });

  it('ne propose rien pour un nom vide — le bouton resterait muet', () => {
    for (const texte of ['', '   ']) {
      expect(choisirSourceParole({ texte, syntheseDisponible: true })).toEqual({
        type: 'aucune',
      });
    }
  });

  it('garde l’audio même quand la synthèse est indisponible', () => {
    expect(
      choisirSourceParole({
        audioUrl: '/audio/wo/ceeb.mp3',
        texte: '',
        syntheseDisponible: false,
      }),
    ).toEqual({ type: 'audio', url: '/audio/wo/ceeb.mp3' });
  });

  describe('quand l’enregistrement refuse de se jouer', () => {
    // Cas courant aujourd'hui : le catalogue déclare `audio/wo/tomate.mp3`
    // alors qu'aucun fichier n'est encore enregistré (tâche 4.1).
    it('retombe sur la synthèse plutôt que de rester muet', () => {
      expect(
        choisirSourceParole({
          audioUrl: 'audio/wo/tomate.mp3',
          texte: 'Tomate fraîche',
          syntheseDisponible: true,
          audioCasse: true,
        }),
      ).toEqual({ type: 'synthese', texte: 'Tomate fraîche', langue: LANGUE_SYNTHESE });
    });

    it('ne propose plus rien si l’appareil n’a pas de voix non plus', () => {
      expect(
        choisirSourceParole({
          audioUrl: 'audio/wo/tomate.mp3',
          texte: 'Tomate fraîche',
          syntheseDisponible: false,
          audioCasse: true,
        }),
      ).toEqual({ type: 'aucune' });
    });

    it('garde l’audio tant qu’il n’a pas échoué', () => {
      expect(
        choisirSourceParole({
          audioUrl: 'audio/wo/tomate.mp3',
          texte: 'Tomate fraîche',
          syntheseDisponible: true,
          audioCasse: false,
        }),
      ).toEqual({ type: 'audio', url: 'audio/wo/tomate.mp3' });
    });
  });
});
