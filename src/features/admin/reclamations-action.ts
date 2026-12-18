'use server';

import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import { ROLES_ADMIN } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { prisma } from '@/lib/prisma';

const schema = z.object({
  claimId: z.string().min(1).max(64),
  statut: z.enum(['EN_EXAMEN', 'ACCEPTEE', 'REFUSEE']),
  resolution: z.string().trim().min(3).max(300),
});

export type ReponseTraitement = { success: true } | { success: false; reason: string };

/**
 * Le gestionnaire tranche une réclamation (tâche 3.21).
 *
 * La décision est écrite avec sa justification, et l'argent ne bouge pas ici :
 * un remboursement passe par `rembourserCommande`, qui sait ce que le
 * prestataire autorise. Séparer les deux évite de promettre un virement que
 * l'API refusera.
 */
export async function traiterReclamation(input: unknown): Promise<ReponseTraitement> {
  const saisie = schema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_ADMIN,'traiter');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const close = saisie.data.statut !== 'EN_EXAMEN';
  const miseAJour = await prisma.claim.updateMany({
    where: { id: saisie.data.claimId, status: { in: ['DEPOSEE', 'EN_EXAMEN'] } },
    data: {
      status: saisie.data.statut,
      resolution: saisie.data.resolution,
      decidedById: role.acteur.id,
      decidedAt: close ? new Date() : null,
    },
  });
  if (miseAJour.count !== 1) return { success: false, reason: 'introuvable' };

  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'RECLAMATION_TRAITEE',
      entity: 'Claim',
      entityId: saisie.data.claimId,
      diff: { statut: saisie.data.statut, resolution: saisie.data.resolution },
    },
  });

  revalidatePath('/[locale]/admin/reclamations', 'page');
  return { success: true };
}
