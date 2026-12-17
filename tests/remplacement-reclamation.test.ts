import { describe, expect, it } from 'vitest';

import {
  DELAI_RECLAMATION_MINUTES,
  fenetreReclamation,
  reclamationPossible,
  reclamationSchema,
} from '@/features/commandes/reclamation';
import {
  PHOTOS_MAX_PAR_RECLAMATION,
  imageProduitSchema,
  urlMedia,
} from '@/features/media/image';
import {
  DELAI_REPONSE_REMPLACEMENT_MINUTES,
  fenetreReponse,
  propositionPossible,
  propositionRecevable,
  propositionRemplacementSchema,
} from '@/features/commandes/remplacement';

describe('propositionRecevable', () => {
  it('accepte un remplacement au même prix, quel que soit le prestataire', () => {
    expect(propositionRecevable('WAVE', 2_000, 2_000)).toBeNull();
    expect(propositionRecevable('AGREGATEUR', 2_000, 2_000)).toBeNull();
  });

  it('refuse un remplacement plus cher : la commande est déjà payée', () => {
    expect(propositionRecevable('AGREGATEUR', 2_000, 2_500)).toBe('plus-cher');
    expect(propositionRecevable('WAVE', 2_000, 2_001)).toBe('plus-cher');
  });

  it('refuse un remplacement moins cher sur Wave, qui ne rembourse qu’en totalité', () => {
    expect(propositionRecevable('WAVE', 2_000, 1_500)).toBe('difference-non-remboursable');
  });

  it('accepte un remplacement moins cher chez un prestataire qui débourse', () => {
    expect(propositionRecevable('AGREGATEUR', 2_000, 1_500)).toBeNull();
  });
});

describe('fenetreReponse', () => {
  const proposeeLe = new Date('2026-12-17T10:00:00Z');

  it('reste ouverte pendant le délai annoncé', () => {
    const fenetre = fenetreReponse(proposeeLe, new Date('2026-12-17T10:10:00Z'));
    expect(fenetre.ouverte).toBe(true);
    expect(fenetre.secondesRestantes).toBe((DELAI_REPONSE_REMPLACEMENT_MINUTES - 10) * 60);
  });

  it('se ferme à la minute près', () => {
    const fenetre = fenetreReponse(proposeeLe, new Date('2026-12-17T10:30:01Z'));
    expect(fenetre.ouverte).toBe(false);
    expect(fenetre.secondesRestantes).toBe(0);
  });
});

describe('propositionPossible', () => {
  it('n’existe qu’avant l’expédition', () => {
    expect(propositionPossible('PAYEE')).toBe(true);
    expect(propositionPossible('EN_PREPARATION')).toBe(true);
    expect(propositionPossible('EN_LIVRAISON')).toBe(false);
    expect(propositionPossible('LIVREE')).toBe(false);
  });
});

describe('propositionRemplacementSchema', () => {
  const valide = {
    orderItemId: 'item1',
    productId: null,
    name: 'Carottes de Niayes',
    unitPrice: 1_200,
    reason: 'Rupture chez le maraîcher',
  };

  it('accepte une proposition complète', () => {
    expect(propositionRemplacementSchema.safeParse(valide).success).toBe(true);
  });

  it('refuse un prix non entier et un motif trop court', () => {
    expect(
      propositionRemplacementSchema.safeParse({ ...valide, unitPrice: 1_200.5 }).success,
    ).toBe(false);
    expect(propositionRemplacementSchema.safeParse({ ...valide, reason: 'x' }).success).toBe(false);
  });
});

describe('fenetreReclamation', () => {
  const livreeLe = new Date('2026-12-17T12:00:00Z');

  it('court trente minutes après la livraison', () => {
    expect(DELAI_RECLAMATION_MINUTES).toBe(30);
    const fenetre = fenetreReclamation(livreeLe, new Date('2026-12-17T12:05:00Z'));
    expect(fenetre.ouverte).toBe(true);
    expect(fenetre.secondesRestantes).toBe(25 * 60);
  });

  it('est fermée sans livraison connue', () => {
    expect(fenetreReclamation(null)).toEqual({
      ouverte: false,
      secondesRestantes: 0,
      fermeA: null,
    });
  });

  it('est fermée après le délai', () => {
    expect(fenetreReclamation(livreeLe, new Date('2026-12-17T12:31:00Z')).ouverte).toBe(false);
  });
});

describe('reclamationPossible', () => {
  const livreeLe = new Date('2026-12-17T12:00:00Z');

  it('exige une commande livrée', () => {
    expect(reclamationPossible('LIVREE', livreeLe, new Date('2026-12-17T12:10:00Z'))).toBe(true);
    expect(reclamationPossible('EN_LIVRAISON', livreeLe, new Date('2026-12-17T12:10:00Z'))).toBe(
      false,
    );
    expect(reclamationPossible('REMBOURSEE', livreeLe, new Date('2026-12-17T12:10:00Z'))).toBe(
      false,
    );
  });
});

describe('reclamationSchema', () => {
  const valide = {
    orderId: 'cmd1',
    kind: 'MANQUANT',
    comment: 'Il manque le sachet de bissap dans le sac.',
    photos: [],
  };

  it('accepte une réclamation sans photo', () => {
    expect(reclamationSchema.safeParse(valide).success).toBe(true);
  });

  it('refuse un commentaire trop court et un motif inconnu', () => {
    expect(reclamationSchema.safeParse({ ...valide, comment: 'manque' }).success).toBe(false);
    expect(reclamationSchema.safeParse({ ...valide, kind: 'AUTRE' }).success).toBe(false);
  });

  it('accepte les photos envoyées depuis la page, dans la limite', () => {
    const photos = Array.from({ length: PHOTOS_MAX_PAR_RECLAMATION }, (_, i) =>
      urlMedia(`ckv9z1a2b3c4d5e6f7g8h9i${i}`),
    );
    expect(reclamationSchema.safeParse({ ...valide, photos }).success).toBe(true);
  });

  it('refuse une photo de trop', () => {
    const photos = Array.from({ length: PHOTOS_MAX_PAR_RECLAMATION + 1 }, (_, i) =>
      urlMedia(`ckv9z1a2b3c4d5e6f7g8h9i${i}`),
    );
    expect(reclamationSchema.safeParse({ ...valide, photos }).success).toBe(false);
  });

  it('refuse une adresse extérieure, même en https', () => {
    // Une fiche produit l'accepterait (des fiches ont été saisies ainsi) ;
    // une réclamation jamais : sinon un client choisirait ce qui s'affiche
    // dans le dashboard d'un gestionnaire.
    expect(
      reclamationSchema.safeParse({ ...valide, photos: ['https://exemple.sn/0.jpg'] }).success,
    ).toBe(false);
    expect(imageProduitSchema.safeParse('https://exemple.sn/0.jpg').success).toBe(true);
  });

  it('refuse un chemin inventé et une adresse vide', () => {
    expect(reclamationSchema.safeParse({ ...valide, photos: ['pas-une-url'] }).success).toBe(false);
    expect(
      reclamationSchema.safeParse({ ...valide, photos: ['/api/media/../../etc/passwd'] }).success,
    ).toBe(false);
    expect(reclamationSchema.safeParse({ ...valide, photos: [''] }).success).toBe(false);
  });

  it('laisse la liste vide quand le champ est absent', () => {
    const { photos, ...sansPhotos } = valide;
    expect(photos).toEqual([]);
    const analyse = reclamationSchema.safeParse(sansPhotos);
    expect(analyse.success).toBe(true);
    if (analyse.success) expect(analyse.data.photos).toEqual([]);
  });
});
