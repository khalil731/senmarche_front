import { describe, expect, it } from 'vitest';

import { demandePartenaireSchema, slugPartenaire } from '@/features/partners/demande';

const valide = {
  type: 'VENDEUSE_MARCHE' as const,
  nom: 'Awa Ndiaye',
  telephone: '+221771234567',
  consentement: true as const,
};

describe('slugPartenaire', () => {
  it('met en minuscules et remplace les séparateurs', () => {
    expect(slugPartenaire('Awa Ndiaye')).toBe('awa-ndiaye');
  });

  it('retire les accents et développe les ligatures', () => {
    expect(slugPartenaire('GIE Bëthio & Sœurs')).toBe('gie-bethio-soeurs');
  });

  it('ne laisse jamais de tiret au début ni à la fin', () => {
    expect(slugPartenaire('  --Marché Castors--  ')).toBe('marche-castors');
  });

  it('retombe sur un slug par défaut quand rien de latin ne subsiste', () => {
    expect(slugPartenaire('نتج')).toBe('partenaire');
  });

  it('borne la longueur à 60 caractères sans tiret final', () => {
    const slug = slugPartenaire('a '.repeat(60));
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('demandePartenaireSchema', () => {
  it('accepte une demande minimale', () => {
    expect(demandePartenaireSchema.safeParse(valide).success).toBe(true);
  });

  it('exige la case d’accord', () => {
    expect(demandePartenaireSchema.safeParse({ ...valide, consentement: false }).success).toBe(
      false,
    );
  });

  it('refuse un numéro qui n’est pas sénégalais', () => {
    expect(demandePartenaireSchema.safeParse({ ...valide, telephone: '0612345678' }).success).toBe(
      false,
    );
  });

  it('refuse un type inconnu', () => {
    expect(demandePartenaireSchema.safeParse({ ...valide, type: 'USINE' }).success).toBe(false);
  });

  it('refuse un nom trop court et coupe les espaces', () => {
    expect(demandePartenaireSchema.safeParse({ ...valide, nom: ' A ' }).success).toBe(false);
    const resultat = demandePartenaireSchema.safeParse({ ...valide, nom: '  Awa Ndiaye  ' });
    expect(resultat.success && resultat.data.nom).toBe('Awa Ndiaye');
  });

  it('refuse un message au-delà de 500 caractères', () => {
    expect(
      demandePartenaireSchema.safeParse({ ...valide, message: 'x'.repeat(501) }).success,
    ).toBe(false);
  });

  it('laisse le lieu et le message facultatifs', () => {
    const resultat = demandePartenaireSchema.safeParse(valide);
    expect(resultat.success && resultat.data.lieu).toBeUndefined();
    expect(resultat.success && resultat.data.message).toBeUndefined();
  });
});
