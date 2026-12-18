import type { Prisma } from '@/generated/prisma/client';

import {regles} from '../admin/regles'
import { niveauPour } from '@/features/fidelite/bareme';

/**
 * Crédit des points à la livraison (tâche 3.7).
 *
 * Appelé **dans la transaction** qui fait passer la commande à `LIVREE` : les
 * points et le statut sont écrits ensemble, ou pas du tout. Idempotent par
 * construction — une seule ligne `COMMANDE` par commande, vérifiée avant
 * écriture, donc une double transition ne double pas les points.
 *
 * Le barème vient de la configuration,
 * et le niveau est recalculé à chaque crédit sur douze mois glissants.
 */
export async function crediterPointsLivraison(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<number> {
  const commande = await tx.order.findUnique({
    where: { id: orderId },
    select: { customerId: true, subtotal: true },
  });
  if (!commande) return 0;

  // Sérialise les livraisons simultanées du même client et la saisie du code.
  await verrouillerClient(tx, commande.customerId);
  const compte = await comptePour(tx, commande.customerId);
  const deja = await tx.loyaltyTransaction.findFirst({
    where: { accountId: compte.id, orderId, reason: 'COMMANDE' },
    select: { id: true },
  });
  if (deja) return 0;

  const premiere = await tx.loyaltyTransaction.count({
    where: { accountId: compte.id, reason: 'COMMANDE' },
  });

  const fidelite=await regles(tx);const points=Math.floor(commande.subtotal/fidelite.fcfaParPoint)
  const autreLivraison =
    premiere === 0 &&
    (await tx.order.findFirst({
      where: { customerId: commande.customerId, status: 'LIVREE', id: { not: orderId } },
      select: { id: true },
    }));
  const premiereLivraison = premiere === 0 && !autreLivraison;
  const bonus = premiereLivraison ? fidelite.bonusPremiereCommande : 0;
  const total = points + bonus;
  if (total <= 0) return 0;

  await tx.loyaltyTransaction.create({
    data: { accountId: compte.id, points, reason: 'COMMANDE', orderId },
  });
  if (bonus > 0) {
    await tx.loyaltyTransaction.create({
      data: { accountId: compte.id, points: bonus, reason: 'PREMIERE_COMMANDE', orderId },
    });
  }

  await actualiser(tx, compte.id, total);
  if (premiereLivraison) {
    const parrain = await tx.user.findFirst({
      where: {
        isBlocked: false,
        id: { not: commande.customerId },
        referrals: { some: { id: commande.customerId } },
      },
      select: { id: true },
    });
    if (parrain) await crediterBonus(tx, parrain.id, 'PARRAINAGE', commande.customerId, orderId);
  }
  return total;
}

export async function verrouillerClient(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id=${userId} FOR NO KEY UPDATE`;
}

async function comptePour(tx: Prisma.TransactionClient, userId: string) {
  const compte = await tx.loyaltyAccount.upsert({
    where: { userId },
    create: { userId },
    update: {},
    select: { id: true },
  });
  await tx.$queryRaw`SELECT id FROM "LoyaltyAccount" WHERE id=${compte.id} FOR UPDATE`;
  return compte;
}

// La clé primaire du mouvement protège le bonus même en cas de rejeu.
export async function crediterBonus(
  tx: Prisma.TransactionClient,
  userId: string,
  reason: 'AVIS' | 'PARRAINAGE',
  source: string,
  orderId?: string,
) {
  const compte = await comptePour(tx, userId);
  const fidelite=await regles(tx);const points = reason === 'AVIS' ? fidelite.bonusAvis : fidelite.bonusParrainage;
  const ajout = await tx.loyaltyTransaction.createMany({
    data: [{ id: reason + ':' + source, accountId: compte.id, reason, points, orderId }],
    skipDuplicates: true,
  });
  if (ajout.count) await actualiser(tx, compte.id, points);
}

async function actualiser(tx: Prisma.TransactionClient, accountId: string, total: number) {
  // Niveau sur douze mois glissants : on recompte plutôt que d'incrémenter,
  // pour que les points tombés hors fenêtre cessent de compter.
  const fenetre = new Date();
  fenetre.setUTCMonth(fenetre.getUTCMonth() - 12);
  const sur12Mois = await tx.loyaltyTransaction.aggregate({
    where: { accountId, points: { gt: 0 }, createdAt: { gte: fenetre } },
    _sum: { points: true },
  });
  const points12m = sur12Mois._sum.points ?? 0;

  await tx.loyaltyAccount.update({
    where: { id: accountId },
    data: {
      balance: { increment: total },
      points12m,
      tier: niveauPour(points12m),
    },
  });
}

/**
 * Débit des points et comptage du code promo, au paiement (tâches 3.7 et 3.9).
 *
 * Pourquoi au paiement et non à la commande : une commande non payée expire au
 * bout de trente minutes, et les points ne doivent pas s'évaporer avec elle.
 * Tant que l'argent n'est pas encaissé, le compte n'est pas touché.
 *
 * Idempotent : une ligne `UTILISATION` par commande. Si le solde a fondu entre
 * la commande et le paiement (rare : une seule commande en attente à la fois),
 * on débite ce qui reste plutôt que de passer le solde en négatif — le client a
 * déjà payé le montant réduit, la réduction lui est due.
 */
export async function appliquerAvantagesPaiement(
  tx: Prisma.TransactionClient,
  orderId: string,
): Promise<void> {
  const commande = await tx.order.findUnique({
    where: { id: orderId },
    select: { customerId: true, pointsUsed: true, promoCodeId: true },
  });
  if (!commande) return;

  if (commande.promoCodeId) {
    await tx.promoCode.update({
      where: { id: commande.promoCodeId },
      data: { usedCount: { increment: 1 } },
    });
  }

  if (commande.pointsUsed <= 0) return;

  const compte = await tx.loyaltyAccount.findUnique({
    where: { userId: commande.customerId },
    select: { id: true, balance: true },
  });
  if (!compte) return;

  const deja = await tx.loyaltyTransaction.findFirst({
    where: { accountId: compte.id, orderId, reason: 'UTILISATION' },
    select: { id: true },
  });
  if (deja) return;

  const debit = Math.min(commande.pointsUsed, compte.balance);
  if (debit <= 0) return;

  await tx.loyaltyTransaction.create({
    data: { accountId: compte.id, points: -debit, reason: 'UTILISATION', orderId },
  });
  await tx.loyaltyAccount.update({
    where: { id: compte.id },
    data: { balance: { decrement: debit } },
  });
}
