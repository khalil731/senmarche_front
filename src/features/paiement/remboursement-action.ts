'use server';

import { revalidatePath } from 'next/cache';

import { ROLES_ADMIN } from '@/features/auth/roles';
import { verifierRole } from '@/features/auth/roles-serveur';
import { demandeRemboursementSchema } from '@/features/paiement/remboursement';
import { executerRemboursement } from '@/features/paiement/remboursement-service';

export type ReponseRemboursement =
  | { success: true; etat: 'rembourse' | 'en-cours' | 'deja-rembourse' }
  | { success: false; reason: string };

/**
 * Rembourser une commande depuis le dashboard (tâches 3.3 et 3.22).
 *
 * Le rôle est revérifié ici : le layout d'administration n'engage que le rendu,
 * une Server Action s'appelle sans lui (règle n° 4). Le montant n'est pas un
 * paramètre du formulaire : on rend ce qui a été payé, vers le moyen d'origine
 * (décisions du 16 décembre) — l'équipe n'a pas à choisir une somme.
 */
export async function rembourserCommande(input: unknown): Promise<ReponseRemboursement> {
  const saisie = demandeRemboursementSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };

  const role = await verifierRole(ROLES_ADMIN,'rembourser');
  if (!role.autorise) return { success: false, reason: 'forbidden' };

  try {
    const resultat = await executerRemboursement({
      orderId: saisie.data.orderId,
      acteurId: role.acteur.id,
      motif: saisie.data.motif,
    });
    if (!resultat.ok) return { success: false, reason: resultat.raison };

    revalidatePath('/[locale]/admin/commandes', 'page');
    revalidatePath('/[locale]/admin/commandes/[id]', 'page');
    return { success: true, etat: resultat.etat };
  } catch (erreur) {
    console.error('[remboursement] échec inattendu', erreur);
    return { success: false, reason: 'erreur' };
  }
}
