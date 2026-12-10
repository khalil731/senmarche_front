import { describe, expect, it } from 'vitest';

import { estErreurSyntheseFatale } from '@/features/a11y/parole';

describe('estErreurSyntheseFatale', () => {
  it('traite comme définitive une panne de voix de l’appareil', () => {
    // Cas réel : Android d'entrée de gamme qui expose l'API `speechSynthesis`
    // sans avoir aucune voix installée.
    for (const erreur of [
      'synthesis-failed',
      'synthesis-unavailable',
      'voice-unavailable',
      'language-unavailable',
      'language-not-supported',
      'not-allowed',
    ]) {
      expect(estErreurSyntheseFatale(erreur), erreur).toBe(true);
    }
  });

  it('ne traite PAS nos propres arrêts comme une panne', () => {
    // `arreter()` et le `cancel()` qui précède chaque relance déclenchent ces
    // deux erreurs : les prendre pour une panne ferait disparaître le bouton
    // au premier appui sur « stop ».
    for (const erreur of ['interrupted', 'canceled']) {
      expect(estErreurSyntheseFatale(erreur), erreur).toBe(false);
    }
  });

  it('ignore les erreurs étrangères à la capacité de parler', () => {
    for (const erreur of ['audio-busy', 'network', 'text-too-long', 'invalid-argument', '']) {
      expect(estErreurSyntheseFatale(erreur), erreur).toBe(false);
    }
  });
});
