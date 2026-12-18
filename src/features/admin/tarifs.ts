import { z } from 'zod';
const montant = z.number().int().positive().max(100_000_000);
const id = z.string().min(1).max(100);
export const tarifs = z
  .discriminatedUnion('type', [
    z.object({
      type: z.literal('lot'),
      lignes: z
        .array(z.object({ id, prix: montant, ancien: montant.or(z.literal(0)) }))
        .min(1)
        .max(25),
    }),
    z.object({
      type: z.literal('flash'),
      id: id.optional(),
      titre: z.string().trim().min(2).max(100),
      debut: z.date(),
      fin: z.date(),
      lignes: z
        .array(z.object({ id, prix: montant }))
        .min(1)
        .max(100),
    }),
  ])
  .refine(
    (v) =>
      new Set(v.lignes.map((l) => l.id)).size === v.lignes.length &&
      (v.type === 'lot' || v.debut < v.fin),
  );
