'use server';

import { revalidatePath } from 'next/cache';

import { z } from 'zod';

import { commande as configCommande } from '@/config/site';
import { ROLES_LIVRAISON } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { appliquerTransitionCommande } from '@/features/commandes/transitions';
import { prisma } from '@/lib/prisma';

const schema = z.object({
  orderId: z.string().min(1).max(64),
  code: z.string().trim().regex(/^[0-9]+$/).max(8),
});

export type ReponseLivraison =
  | { success: true }
  | { success: false; reason: 'invalid' | 'forbidden' | 'introuvable' | 'code' | 'etat' };

/**
 * Le livreur confirme une remise avec le code du client (tâche 3.10).
 *
 * Le code à quatre chiffres est la preuve de remise : le client le lit sur son
 * suivi, le livreur le saisit. Trois vérifications, dans cet ordre : le rôle,
 * **la commande est bien la sienne**, puis le code. Sans la deuxième, un
 * livreur pourrait clore la tournée d'un collègue.
 *
 * ⚠️ L'usage du code reste à confirmer avec la commanditaire (question 4.3) :
 * c'est le modèle décrit au cahier des charges, pas une décision écrite.
 */
export async function confirmerLivraison(input: unknown): Promise<ReponseLivraison> {
  const saisie = schema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };
  if (saisie.data.code.length !== configCommande.longueurCodeLivraison) {
    return { success: false, reason: 'code' };
  }

  const role = await verifierRole(ROLES_LIVRAISON);
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  const commande = await prisma.order.findFirst({
    where: { id: saisie.data.orderId, courierId: role.acteur.id },
    select: { id: true, status: true, deliveryCode: true },
  });
  if (!commande) return { success: false, reason: 'introuvable' };
  if (commande.status !== 'EN_LIVRAISON') return { success: false, reason: 'etat' };
  if (commande.deliveryCode !== saisie.data.code) return { success: false, reason: 'code' };

  const resultat = await appliquerTransitionCommande(commande.id, 'LIVREE', {
    byUserId: role.acteur.id,
    note: 'Remise confirmée par le livreur avec le code du client.',
  });
  if (resultat !== 'ok') return { success: false, reason: 'etat' };

  await prisma.auditLog.create({
    data: {
      userId: role.acteur.id,
      action: 'LIVRAISON_CONFIRMEE',
      entity: 'Order',
      entityId: commande.id,
    },
  });

  revalidatePath('/[locale]/livreur', 'page');
  return { success: true };
}
