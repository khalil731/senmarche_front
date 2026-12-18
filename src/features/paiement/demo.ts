'use server';

import { headers } from 'next/headers';

import { appliquerAvantagesPaiement } from '@/features/fidelite/credit';
import { preparerCommandePaiement, type ErreurPaiement } from '@/features/paiement/commande';
import { paiementDemoActif } from '@/features/paiement/demo-regle';
import type { Avantages } from '@/features/paiement/actions';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * Paiement de démonstration — préproduction uniquement.
 *
 * Tant que les clés Wave et PayDunya n'existent pas (tâche 0.1), aucune
 * commande ne peut être payée, donc ni le suivi, ni l'annulation sous
 * 10 minutes, ni la livraison, ni la réclamation ne peuvent être montrés à
 * la commanditaire. Avec `PAIEMENT_DEMO=1` — et seulement ainsi — le panier
 * propose un troisième moyen, clairement nommé « démonstration » :
 *
 * - la commande est préparée par **le même code** que Wave et Orange Money
 *   (prix relus en base, stock, adresse à Dakar, points, code promo) ;
 * - le paiement est marqué `SUCCES` par le serveur, avec le prestataire
 *   `DEMO` : on le reconnaît partout, et il ne se confond jamais avec un
 *   vrai encaissement ;
 * - son remboursement réussit sans appel extérieur (remboursement-service).
 *
 * Aucun argent ne circule. La variable se retire avant l'ouverture au
 * public (docs/11_RECETTE_ET_DEPLOIEMENT.md).
 */
export async function payerEnDemo(
  addressId: string,
  slot: string,
  avantages: Avantages = {},
): Promise<{ ok: true; numero: string } | { ok: false; reason: ErreurPaiement }> {
  if (!paiementDemoActif()) return { ok: false, reason: 'configuration' };
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { ok: false, reason: 'non-connecte' };

  const preparation = await preparerCommandePaiement(
    session.user.id,
    addressId,
    slot,
    'DEMO',
    avantages.points ?? 0,
    avantages.codePromo,
    avantages.sousTotal,
  );
  if (typeof preparation === 'string') return { ok: false, reason: preparation };
  if (preparation.kind === 'existant') return { ok: false, reason: 'session-en-cours' };

  await prisma.$transaction(async (tx) => {
    const verrou = await tx.payment.updateMany({
      where: { id: preparation.paymentId, provider: 'DEMO', status: 'INITIE' },
      data: {
        status: 'SUCCES',
        verifiedAt: new Date(),
        providerRef: `DEMO-${preparation.orderId}`,
        rawPayload: { demonstration: true },
      },
    });
    if (verrou.count !== 1) throw new Error('Paiement de démonstration déjà traité');
    const commande = await tx.order.updateMany({
      where: { id: preparation.orderId, status: 'EN_ATTENTE_PAIEMENT' },
      data: { status: 'PAYEE' },
    });
    if (commande.count !== 1) throw new Error('Commande non payable');
    await tx.orderStatusEvent.create({
      data: {
        orderId: preparation.orderId,
        status: 'PAYEE',
        note: 'Paiement de démonstration (préproduction) : aucun argent encaissé.',
      },
    });
    await appliquerAvantagesPaiement(tx, preparation.orderId);
    await tx.cartItem.deleteMany({ where: { cart: { userId: session.user.id } } });
  });

  return { ok: true, numero: preparation.orderNumber };
}
