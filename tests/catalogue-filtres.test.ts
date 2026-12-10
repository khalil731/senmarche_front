import { describe, expect, it } from 'vitest';

import {
  PAGES_MAX,
  TRI_PAR_DEFAUT,
  aMoinsUnFiltre,
  lireFiltres,
  versUrl,
} from '@/features/catalog/filtres';

/**
 * Les filtres du catalogue viennent d'une URL, donc de l'extérieur : un lien
 * partagé sur WhatsApp, un favori d'il y a trois mois, un robot qui essaie
 * `?page=99999`. Aucune de ces entrées ne doit faire tomber la page — elle
 * doit retomber sur une grille sensée.
 */
describe('lireFiltres', () => {
  it('donne des valeurs par défaut sans paramètre', () => {
    // Sans borne de prix, le schéma n'émet pas du tout les clés `prixMin` /
    // `prixMax` — les lister ici avec `undefined` n'assertait rien, `toEqual`
    // ignorant les propriétés indéfinies de l'attendu. L'absence de borne est
    // couverte plus bas, via un accès `.prixMin` insensible à ce détail.
    expect(lireFiltres({})).toEqual({
      tri: TRI_PAR_DEFAUT,
      local: false,
      promo: false,
      gie: false,
      page: 1,
    });
  });

  it('lit les bornes de prix en entiers', () => {
    const filtres = lireFiltres({ prixMin: '200', prixMax: '1500' });
    expect(filtres.prixMin).toBe(200);
    expect(filtres.prixMax).toBe(1500);
  });

  it('ignore une borne de prix laissée vide', () => {
    // Cas normal du formulaire GET : un champ vide est quand même envoyé.
    // `Number('')` vaut 0, et un `prixMax` à 0 ne renverrait aucun produit.
    const filtres = lireFiltres({ prixMin: '', prixMax: '' });
    expect(filtres.prixMin).toBeUndefined();
    expect(filtres.prixMax).toBeUndefined();
  });

  it('refuse un prix décimal (règle n° 1 : le FCFA est un entier)', () => {
    expect(lireFiltres({ prixMin: '99.5' }).prixMin).toBeUndefined();
  });

  it('remet les bornes inversées dans le bon ordre', () => {
    const filtres = lireFiltres({ prixMin: '2000', prixMax: '500' });
    expect([filtres.prixMin, filtres.prixMax]).toEqual([500, 2000]);
  });

  it("ne tient pour vrai qu'un drapeau à 1", () => {
    expect(lireFiltres({ local: '1' }).local).toBe(true);
    expect(lireFiltres({ local: '0' }).local).toBe(false);
    expect(lireFiltres({ local: 'false' }).local).toBe(false);
    expect(lireFiltres({ local: 'oui' }).local).toBe(false);
    // `promo` et `gie` partagent le même schéma : la règle vaut pour eux aussi.
    expect(lireFiltres({ promo: '1', gie: '1' })).toMatchObject({ promo: true, gie: true });
    expect(lireFiltres({ promo: 'true', gie: 'oui' })).toMatchObject({ promo: false, gie: false });
  });

  it('retombe sur le tri par défaut si le tri est inconnu', () => {
    expect(lireFiltres({ tri: 'au-hasard' }).tri).toBe(TRI_PAR_DEFAUT);
    // Paramètre répété : la valeur arrive en tableau.
    expect(lireFiltres({ tri: ['prix-croissant', 'nouveautes'] }).tri).toBe(TRI_PAR_DEFAUT);
  });

  it('garde un tri connu', () => {
    expect(lireFiltres({ tri: 'prix-decroissant' }).tri).toBe('prix-decroissant');
  });

  it('borne la pagination', () => {
    expect(lireFiltres({ page: '3' }).page).toBe(3);
    expect(lireFiltres({ page: '0' }).page).toBe(1);
    expect(lireFiltres({ page: '-2' }).page).toBe(1);
    expect(lireFiltres({ page: 'abc' }).page).toBe(1);
    // Garde-fou : pas de lecture de millions de lignes sur un simple lien.
    expect(lireFiltres({ page: '99999' }).page).toBe(1);
    expect(lireFiltres({ page: String(PAGES_MAX) }).page).toBe(PAGES_MAX);
  });

  it('accepte un URLSearchParams', () => {
    expect(lireFiltres(new URLSearchParams('local=1&tri=nouveautes')).local).toBe(true);
  });
});

describe('versUrl', () => {
  it("n'écrit rien quand tout est au défaut", () => {
    expect(versUrl('/marche', lireFiltres({}))).toBe('/marche');
  });

  it('garde les filtres et omet le tri par défaut', () => {
    expect(versUrl('/marche', lireFiltres({ local: '1', prixMax: '1000' }))).toBe(
      '/marche?prixMax=1000&local=1',
    );
  });

  it("n'écrit la page qu'à partir de la deuxième", () => {
    expect(versUrl('/marche', lireFiltres({ page: '1' }))).toBe('/marche');
    expect(versUrl('/marche', lireFiltres({ page: '2' }))).toBe('/marche?page=2');
  });

  it('sérialise le filtre GIE', () => {
    // L'ordre des paramètres est celui de `versParametres`, pas celui de la saisie.
    expect(versUrl('/marche', lireFiltres({ gie: '1', local: '1' }))).toBe('/marche?local=1&gie=1');
  });

  it('fait un aller-retour fidèle', () => {
    const filtres = lireFiltres({
      tri: 'prix-croissant',
      prixMin: '500',
      promo: '1',
      gie: '1',
      page: '3',
    });
    const url = versUrl('/marche/fruits', filtres);
    expect(lireFiltres(new URLSearchParams(url.split('?')[1]))).toEqual(filtres);
  });
});

describe('aMoinsUnFiltre', () => {
  it('ne compte pas le tri comme un filtre', () => {
    // Le tri réordonne, il ne cache rien : pas de bouton « Tout effacer » pour ça.
    expect(aMoinsUnFiltre(lireFiltres({ tri: 'nouveautes', page: '2' }))).toBe(false);
  });

  it('repère ce qui restreint la grille', () => {
    expect(aMoinsUnFiltre(lireFiltres({ local: '1' }))).toBe(true);
    expect(aMoinsUnFiltre(lireFiltres({ promo: '1' }))).toBe(true);
    expect(aMoinsUnFiltre(lireFiltres({ gie: '1' }))).toBe(true);
    expect(aMoinsUnFiltre(lireFiltres({ prixMin: '100' }))).toBe(true);
    expect(aMoinsUnFiltre(lireFiltres({ prixMax: '100' }))).toBe(true);
  });
});
