import { describe, expect, it } from 'vitest';

import {
  adresseSchema,
  bornesSenegal,
  champsEnErreur,
  type AdresseSaisie,
} from '@/features/account/adresse';

/**
 * Règle n° 11 de CLAUDE.md : le formulaire de `/compte` et la Server Action
 * `enregistrerAdresse` partagent ce schéma. Le tester une fois couvre donc les
 * deux côtés — et surtout le côté serveur, qui ne doit jamais croire le client.
 */
const adresseValide: AdresseSaisie = {
  label: 'Maison',
  regionId: 'SN-DK',
  zoneId: null,
  district: 'Liberté 6',
  landmark: null,
  lat: 14.69,
  lng: -17.45,
  isDefault: false,
};

const champs = (saisie: unknown) => {
  const resultat = adresseSchema.safeParse(saisie);
  return resultat.success ? new Set<string>() : champsEnErreur(resultat.error);
};

describe('adresseSchema', () => {
  it('accepte une adresse de Dakar avec son épingle', () => {
    expect(adresseSchema.safeParse(adresseValide).success).toBe(true);
  });

  it("accepte une adresse sans épingle : la carte reste facultative", () => {
    expect(
      adresseSchema.safeParse({ ...adresseValide, lat: null, lng: null }).success,
    ).toBe(true);
  });

  it('accepte un repère et une zone renseignés', () => {
    const resultat = adresseSchema.safeParse({
      ...adresseValide,
      zoneId: 'clz0000000000000000000000',
      landmark: 'Derrière la mosquée, portail bleu',
    });
    expect(resultat.success).toBe(true);
  });

  it('coupe les espaces autour du quartier et du libellé', () => {
    const resultat = adresseSchema.parse({
      ...adresseValide,
      label: '  Maison  ',
      district: '  Liberté 6 ',
    });
    expect(resultat.label).toBe('Maison');
    expect(resultat.district).toBe('Liberté 6');
  });
});

describe('adresseSchema — épingle hors du Sénégal', () => {
  it('refuse une épingle à Paris', () => {
    expect(champs({ ...adresseValide, lat: 48.85, lng: 2.35 })).toEqual(new Set(['lat', 'lng']));
  });

  it('refuse une épingle au large, à l’ouest de Dakar', () => {
    expect(champs({ ...adresseValide, lng: -19.2 })).toEqual(new Set(['lng']));
  });

  it('refuse une épingle au sud de la Casamance', () => {
    expect(champs({ ...adresseValide, lat: 11.4 })).toEqual(new Set(['lat']));
  });

  it('accepte les quatre coins du cadre, bornes incluses', () => {
    const [[ouest, sud], [est, nord]] = bornesSenegal;
    for (const [lat, lng] of [
      [sud, ouest],
      [sud, est],
      [nord, ouest],
      [nord, est],
    ]) {
      expect(
        adresseSchema.safeParse({ ...adresseValide, lat, lng }).success,
        `coin ${lat} / ${lng}`,
      ).toBe(true);
    }
  });
});

describe('adresseSchema — une latitude seule ne désigne rien', () => {
  it('refuse une latitude sans longitude', () => {
    expect(champs({ ...adresseValide, lng: null })).toEqual(new Set(['lat']));
  });

  it('refuse une longitude sans latitude', () => {
    expect(champs({ ...adresseValide, lat: null })).toEqual(new Set(['lat']));
  });
});

describe('adresseSchema — champs du formulaire', () => {
  it('refuse un libellé trop court ou trop long', () => {
    expect(champs({ ...adresseValide, label: 'M' })).toEqual(new Set(['label']));
    expect(champs({ ...adresseValide, label: 'M'.repeat(41) })).toEqual(new Set(['label']));
  });

  it('refuse un quartier trop court et un repère trop long', () => {
    expect(champs({ ...adresseValide, district: 'L' })).toEqual(new Set(['district']));
    expect(champs({ ...adresseValide, landmark: 'x'.repeat(201) })).toEqual(new Set(['landmark']));
  });

  it("refuse un code de région qui n'est pas au format ISO du Sénégal", () => {
    for (const regionId of ['DK', 'FR-75', 'SN-dk', 'SN-DKR', '']) {
      expect(champs({ ...adresseValide, regionId }), regionId).toEqual(new Set(['regionId']));
    }
  });

  // `DeliveryZone.id` est le slug semé par `prisma/seed.ts`, pas un cuid :
  // exiger un cuid interdisait de choisir la moindre zone dans la liste.
  it('accepte les slugs de zone réellement semés pour Dakar', () => {
    for (const zoneId of ['dakar-plateau', 'almadies', 'keur-massar', 'parcelles']) {
      expect(adresseSchema.safeParse({ ...adresseValide, zoneId }).success, zoneId).toBe(true);
    }
  });

  it("refuse un identifiant de zone qui n'a pas la forme d'un slug", () => {
    for (const zoneId of ['Dakar Plateau', 'dakar_plateau', '-dakar', 'dakar--plateau', '']) {
      expect(champs({ ...adresseValide, zoneId }), zoneId).toEqual(new Set(['zoneId']));
    }
  });

  // `isDefault` n'est pas facultatif : un formulaire qui oublie la case laisse
  // le serveur deviner, et c'est ainsi qu'on se retrouve sans adresse par défaut.
  it('exige de dire si l’adresse devient celle par défaut', () => {
    const sansDefaut: Partial<AdresseSaisie> = { ...adresseValide };
    delete sansDefaut.isDefault;
    expect(champs(sansDefaut)).toEqual(new Set(['isDefault']));
  });
});

describe('champsEnErreur', () => {
  it('rassemble tous les champs fautifs d’un coup, pour les afficher ensemble', () => {
    expect(champs({ ...adresseValide, label: '', district: '', regionId: 'XX' })).toEqual(
      new Set(['label', 'district', 'regionId']),
    );
  });
});
