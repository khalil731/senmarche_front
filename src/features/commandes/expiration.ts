import { verifierEtAppliquerFacturePayDunya } from '@/features/paiement/confirmation-paydunya';
import { annulerCommandePaiement } from '@/features/paiement/commande';
import { rechercherSessionWave, verifierEtAppliquerSessionWave } from '@/features/paiement/wave';
import { prisma } from '@/lib/prisma';

/** Expire un petit lot à chaque passage du cron, en vérifiant d'abord les paiements connus. */
export async function expirerCommandesNonPayees(limite = 5) {
  const commandes = await prisma.order.findMany({
    where: {
      status: 'EN_ATTENTE_PAIEMENT',
      expiresAt: { lte: new Date() },
      payments: { some: { status: 'INITIE' } },
    },
    orderBy: { expiresAt: 'asc' },
    take: limite,
    select: {
      id: true,
      payments: {
        where: { status: 'INITIE' },
        select: { id: true, provider: true, providerRef: true },
        take: 1,
      },
    },
  });

  let annulees = 0;
  let conservees = 0;
  for (const commande of commandes) {
    const paiement = commande.payments[0];
    if (!paiement) continue;

    let resultat: string | null = null;
    try {
      if (paiement.provider === 'WAVE') {
        const session = paiement.providerRef
          ? { id: paiement.providerRef }
          : await rechercherSessionWave(commande.id);
        if (session) resultat = await verifierEtAppliquerSessionWave(session.id, commande.id);
      } else if (paiement.provider === 'AGREGATEUR' && paiement.providerRef) {
        resultat = await verifierEtAppliquerFacturePayDunya(paiement.providerRef, commande.id);
      }
    } catch {
      resultat = 'indisponible';
    }

    // Ne pas relâcher le stock si le fournisseur ne peut pas répondre : une
    // transaction déjà payée ne doit jamais devenir une commande annulée.
    if (resultat === 'indisponible' || resultat === 'incoherent' || resultat === 'introuvable') {
      conservees += 1;
      continue;
    }
    if (resultat === 'paye') continue;
    if (resultat === 'expire' || resultat === 'annule') {
      annulees += 1;
      continue;
    }

    if (await annulerCommandePaiement(commande.id, paiement.id, 'EXPIRE')) annulees += 1;
  }

  return { examinees: commandes.length, annulees, conservees };
}
