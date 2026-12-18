import { prisma } from '@/lib/prisma';
import { codes, normaliser, sections } from './permissions';
import { z } from 'zod';

export const modele = z.object({
  nom: z.string().trim().min(2).max(48),
  actions: z
    .array(z.enum(codes))
    .min(1)
    .max(codes.length)
    .transform(normaliser)
    .refine((a) => sections.some((s) => a.includes(s))),
});
export type Profil = z.infer<typeof modele>;
export async function profils() {
  const rows = await prisma.setting.findMany({
    where: { key: { startsWith: 'profil:' } },
    orderBy: { key: 'asc' },
  });
  return rows.map((row) => modele.parse(row.value));
}
export async function affectation(id: string) {
  const row = await prisma.setting.findUnique({ where: { key: 'agent:' + id } });
  if (!row) return null;
  const initial = modele.parse(row.value);
  const current = await prisma.setting.findUnique({
    where: { key: 'profil:' + initial.nom.toLowerCase() },
  });
  return current ? modele.parse(current.value) : initial;
}
