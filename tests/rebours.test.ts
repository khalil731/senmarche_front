import { describe, expect, it } from 'vitest';

import { decomposerReste, deuxChiffres, resteJusqua } from '@/features/accueil/rebours';

const SECONDE = 1000;
const MINUTE = 60 * SECONDE;
const HEURE = 60 * MINUTE;
const JOUR = 24 * HEURE;

describe('decomposerReste', () => {
  it('découpe une durée en jours, heures, minutes, secondes', () => {
    expect(decomposerReste(2 * JOUR + 3 * HEURE + 4 * MINUTE + 5 * SECONDE)).toEqual({
      jours: 2,
      heures: 3,
      minutes: 4,
      secondes: 5,
      termine: false,
    });
  });

  it('ignore les millisecondes restantes', () => {
    expect(decomposerReste(90 * SECONDE + 999)).toMatchObject({ minutes: 1, secondes: 30 });
  });

  it('ramène une durée négative à zéro et marque la fin', () => {
    // L'horloge d'un téléphone peut être en avance sur le serveur : un rebours
    // ne doit jamais afficher de valeur négative.
    expect(decomposerReste(-5 * MINUTE)).toEqual({
      jours: 0,
      heures: 0,
      minutes: 0,
      secondes: 0,
      termine: true,
    });
  });

  it('considère zéro comme terminé', () => {
    expect(decomposerReste(0).termine).toBe(true);
  });
});

describe('resteJusqua', () => {
  const maintenant = Date.parse('2026-12-09T10:00:00.000Z');

  it('accepte une date', () => {
    expect(resteJusqua(new Date(maintenant + 2 * HEURE), maintenant)).toMatchObject({
      heures: 2,
      termine: false,
    });
  });

  it('accepte une chaîne ISO (ce que le serveur passe au client)', () => {
    expect(resteJusqua('2026-12-09T10:30:00.000Z', maintenant)).toMatchObject({ minutes: 30 });
  });

  it('se comporte comme une vente terminée si la date est illisible', () => {
    expect(resteJusqua('pas une date', maintenant).termine).toBe(true);
  });
});

describe('deuxChiffres', () => {
  it('complète à deux chiffres pour que la largeur ne bouge pas', () => {
    expect(deuxChiffres(7)).toBe('07');
    expect(deuxChiffres(42)).toBe('42');
  });

  it('borne les valeurs aberrantes', () => {
    expect(deuxChiffres(-1)).toBe('00');
    expect(deuxChiffres(1234)).toBe('99');
  });
});
