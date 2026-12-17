import { PaymentStatus } from '@/generated/prisma/client';
import { annulerCommandePaiement } from '@/features/paiement/commande';
import { confirmerFacturePayDunya } from '@/features/paiement/paydunya';
import { appliquerAvantagesPaiement } from '@/features/fidelite/credit';
import { prisma } from '@/lib/prisma';

export async function verifierEtAppliquerFacturePayDunya(token: string, orderId?: string) {
  let paiement = await prisma.payment.findFirst({
    where: { provider: 'AGREGATEUR', providerRef: token },
    select: {
      id: true,
      orderId: true,
      amount: true,
      status: true,
      order: { select: { total: true, status: true, customerId: true } },
    },
  });

  // L'IPN peut arriver juste avant que la réponse de création ne soit écrite.
  // Le hash signé par PayDunya et la confirmation API lient alors le token à
  // la commande indiquée dans custom_data.
  if (!paiement && orderId && orderId.length <= 40) {
    const candidat = await prisma.payment.findFirst({
      where: { orderId, provider: 'AGREGATEUR', providerRef: null, status: PaymentStatus.INITIE },
      select: { id: true },
    });
    if (candidat) {
      await prisma.payment.updateMany({
        where: { id: candidat.id, providerRef: null, status: PaymentStatus.INITIE },
        data: { providerRef: token },
      });
      paiement = await prisma.payment.findFirst({
        where: { provider: 'AGREGATEUR', providerRef: token },
        select: {
          id: true,
          orderId: true,
          amount: true,
          status: true,
          order: { select: { total: true, status: true, customerId: true } },
        },
      });
    }
  }
  if (!paiement) return 'introuvable' as const;

  const facture = await confirmerFacturePayDunya(token);
  if (!facture) return 'indisponible' as const;
  if (
    facture.token !== token ||
    facture.total !== paiement.amount ||
    paiement.amount !== paiement.order.total ||
    (orderId && orderId !== paiement.orderId)
  )
    return 'incoherent' as const;

  if (facture.status === 'pending') return 'en_attente' as const;
  if (facture.status === 'cancelled' || facture.status === 'failed') {
    await annulerCommandePaiement(
      paiement.orderId,
      paiement.id,
      facture.status === 'cancelled' ? 'EXPIRE' : 'ECHEC',
    );
    return 'annule' as const;
  }
  if (paiement.status === PaymentStatus.SUCCES || paiement.order.status === 'PAYEE') {
    return 'paye' as const;
  }

  const applique = await prisma.$transaction(async (tx) => {
    const verrou = await tx.payment.updateMany({
      where: { id: paiement.id, status: PaymentStatus.INITIE },
      data: {
        status: PaymentStatus.SUCCES,
        verifiedAt: new Date(),
        rawPayload: JSON.parse(JSON.stringify(facture.raw)),
      },
    });
    if (!verrou.count) return false;
    const order = await tx.order.updateMany({
      where: { id: paiement.orderId, status: 'EN_ATTENTE_PAIEMENT' },
      data: { status: 'PAYEE' },
    });
    if (order.count !== 1) throw new Error('Commande non payable');
    await tx.orderStatusEvent.create({
      data: {
        orderId: paiement.orderId,
        status: 'PAYEE',
        note: 'Paiement Orange Money vérifié par PayDunya.',
      },
    });
    // Points dépensés et code promo comptés maintenant, dans la transaction du
    // paiement : avant l'encaissement, le compte de fidélité n'est pas touché.
    await appliquerAvantagesPaiement(tx, paiement.orderId);
    await tx.cartItem.deleteMany({ where: { cart: { userId: paiement.order.customerId } } });
    return true;
  });
  if (applique) return 'paye' as const;
  const statut = await prisma.payment.findUnique({
    where: { id: paiement.id },
    select: { status: true },
  });
  return statut?.status === PaymentStatus.SUCCES ? ('paye' as const) : ('en_attente' as const);
}
