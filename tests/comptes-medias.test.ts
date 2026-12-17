import { describe, expect, it } from 'vitest';

import {
  DOMAINE_TECHNIQUE,
  emailAffichable,
  emailFacultatifSchema,
  emailTechniquePour,
  estEmailTechnique,
} from '@/features/auth/email';
import {
  IMAGES_MAX_PAR_PRODUIT,
  TAILLE_MAX_OCTETS,
  estImageStockee,
  imageProduitSchema,
  typeImageAccepte,
  urlMedia,
} from '@/features/media/image';

describe('e-mail de compte', () => {
  it('reconnaît l’adresse technique de l’inscription par OTP', () => {
    expect(estEmailTechnique(`221771234567${DOMAINE_TECHNIQUE}`)).toBe(true);
    expect(estEmailTechnique('awa@exemple.sn')).toBe(false);
    expect(estEmailTechnique(null)).toBe(false);
  });

  it('ne montre jamais l’adresse technique au client', () => {
    expect(emailAffichable(`221771234567${DOMAINE_TECHNIQUE}`)).toBeNull();
    expect(emailAffichable('awa@exemple.sn')).toBe('awa@exemple.sn');
    expect(emailAffichable(null)).toBeNull();
  });

  it('fabrique la même forme d’adresse technique que Better Auth', () => {
    expect(emailTechniquePour('+221771234567')).toBe(`221771234567${DOMAINE_TECHNIQUE}`);
  });

  it('transforme un champ vide en absence d’adresse, pas en chaîne vide', () => {
    expect(emailFacultatifSchema.parse('')).toBeNull();
    expect(emailFacultatifSchema.parse('  AWA@Exemple.SN ')).toBe('awa@exemple.sn');
  });

  it('refuse une adresse mal formée et le domaine réservé', () => {
    expect(emailFacultatifSchema.safeParse('pas-une-adresse').success).toBe(false);
    expect(
      emailFacultatifSchema.safeParse(`221771234567${DOMAINE_TECHNIQUE}`).success,
    ).toBe(false);
  });
});

describe('images du catalogue', () => {
  it('n’accepte que les trois formats sûrs', () => {
    expect(typeImageAccepte('image/jpeg')).toBe(true);
    expect(typeImageAccepte('image/png')).toBe(true);
    expect(typeImageAccepte('image/webp')).toBe(true);
    expect(typeImageAccepte('image/svg+xml')).toBe(false);
    expect(typeImageAccepte('application/pdf')).toBe(false);
  });

  it('accepte une photo envoyée depuis le dashboard', () => {
    const url = urlMedia('ckv9z1a2b3c4d5e6f7g8h9i0');
    expect(url).toBe('/api/media/ckv9z1a2b3c4d5e6f7g8h9i0');
    expect(estImageStockee(url)).toBe(true);
    expect(imageProduitSchema.safeParse(url).success).toBe(true);
  });

  it('accepte encore une adresse https saisie à la main', () => {
    expect(imageProduitSchema.safeParse('https://images.exemple.sn/bissap.jpg').success).toBe(
      true,
    );
  });

  it('refuse le http simple, un chemin inventé et une adresse vide', () => {
    expect(imageProduitSchema.safeParse('http://exemple.sn/a.jpg').success).toBe(false);
    expect(imageProduitSchema.safeParse('/api/media/../../etc/passwd').success).toBe(false);
    expect(imageProduitSchema.safeParse('/uploads/photo.jpg').success).toBe(false);
    expect(imageProduitSchema.safeParse('').success).toBe(false);
  });

  it('garde des limites raisonnables pour un téléphone à Dakar', () => {
    expect(IMAGES_MAX_PAR_PRODUIT).toBe(6);
    expect(TAILLE_MAX_OCTETS).toBe(2 * 1024 * 1024);
  });
});
