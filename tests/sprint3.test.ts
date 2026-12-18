import { it, expect, vi } from 'vitest';
import { tarifs } from '@/features/admin/tarifs';
import { platSchema } from '@/features/admin/plat';
import { ecartPreparation } from '@/features/commandes/remplacement';
import { prixEffectif, venteFlashActiveWhere } from '@/features/catalog/flash';
vi.mock('@/lib/prisma', () => ({ prisma: {} }));
const ligne = { id: 'p', ancien: 1500, prix: 1200 };
const flash = {
  type: 'flash',
  titre: 'Marché',
  debut: new Date(0),
  fin: new Date(100),
  lignes: [ligne],
};
it('valide une vente et un lot', () => {
  expect(tarifs.safeParse(flash).success).toBe(true);
  expect(tarifs.safeParse({ type: 'lot', lignes: [ligne] }).success).toBe(true);
});
it.each([[], [ligne, ligne], [{ ...ligne, prix: 0 }], [{ ...ligne, prix: 0.5 }]])(
  'rejette les lots incorrects %#',
  (...lignes) => {
    expect(tarifs.safeParse({ type: 'lot', lignes }).success).toBe(false);
  },
);
it('refuse les périodes vides et exclut la date finale', () => {
  expect(tarifs.safeParse({ ...flash, fin: flash.debut }).success).toBe(false);
  expect(venteFlashActiveWhere(flash.fin)).toEqual({
    startsAt: { lte: flash.fin },
    endsAt: { gt: flash.fin },
  });
});
it('ne facture jamais plus que le prix courant', () => {
  for (const [prix, attendu] of [
    [800, 800],
    [1700, 1500],
  ])
    expect(prixEffectif({ price: 1500, flashSales: [{ salePrice: prix }] })).toBe(attendu);
  expect(prixEffectif({ price: 1500, flashSales: [] })).toBe(1500);
});
it('refuse un audio non HTTPS', () => {
  expect(platSchema.shape.audioWo.safeParse('http://exemple.sn/a.mp3').success).toBe(false);
  expect(platSchema.shape.audioWo.safeParse('https://exemple.sn/a.mp3').success).toBe(true);
});
it('calcule les retraits et baisses de prix sans modifier la somme payée', () => {
  expect(
    ecartPreparation(3000, [
      { unitPrice: 900, quantity: 2, removedAt: null },
      { unitPrice: 1000, quantity: 1, removedAt: new Date() },
    ]),
  ).toBe(1200);
});
