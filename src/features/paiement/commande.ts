import { offreActive, prixEffectif } from '@/features/catalog/flash';
import { randomInt } from 'node:crypto';

import { publicProductWhere, estProduitPublic } from '@/features/catalog/visibility';
import { commande as configCommande } from '@/config/site';
import {
  pointsConsommes,
  reductionPourPoints,
  utilisationPointsValide,
} from '@/features/fidelite/bareme';
import {montantEligible} from '../promos/selection'
import { evaluerCodePromo, normaliserCodePromo } from '@/features/promos/code';
import { margeSenMarche, partPartenaire } from '@/lib/money';
import { prisma } from '@/lib/prisma';
import { numeroCommande } from '@/features/paiement/wave';

/** `DEMO` : préproduction uniquement, voir `features/paiement/demo.ts`. */
export type PrestatairePaiement = 'WAVE' | 'AGREGATEUR' | 'DEMO';
export type ErreurPaiement =
  | 'non-connecte'
  | 'adresse'
  | 'panier'
  | 'prix-modifie'
  | 'stock'
  | 'minimum'
  | 'points'
  | 'code-promo'
  | 'configuration'
  | 'indisponible'
  | 'session-en-cours';

export type CommandePrete =
  | { kind: 'existant'; provider: PrestatairePaiement; checkoutUrl: string }
  | {
      kind: 'nouveau';
      provider: PrestatairePaiement;
      orderId: string;
      orderNumber: string;
      total: number;
      paymentId: string;
    };

type Creneau = 'matin' | 'midi' | 'soir';

export async function preparerCommandePaiement(
  userId: string,
  addressId: string,
  slot: string,
  provider: PrestatairePaiement,
  /** Teranga Points à convertir en réduction (tâche 3.7), multiples de tranche. */
  pointsUtilises = 0,
  /** Code promo saisi au panier (tâche 3.9). */
  codePromo?: string,
  sousTotalAffiche?: number,
): Promise<CommandePrete | ErreurPaiement> {
  if (!['matin', 'midi', 'soir'].includes(slot)) return 'panier';
  if (!Number.isInteger(pointsUtilises) || pointsUtilises < 0) return 'points';

  try {
    return await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))::text`;
      const paiementOuvert = await tx.order.findFirst({
        where: {
          customerId: userId,
          status: 'EN_ATTENTE_PAIEMENT',
          expiresAt: { gt: new Date() },
          payments: { some: { provider: { in: ['WAVE', 'AGREGATEUR'] }, status: 'INITIE' } },
        },
        orderBy: { createdAt: 'desc' },
        select: {
          payments: {
            where: { provider: { in: ['WAVE', 'AGREGATEUR'] }, status: 'INITIE' },
            select: { provider: true, checkoutUrl: true },
            take: 1,
          },
        },
      });
      if (paiementOuvert) {
        const paiement = paiementOuvert.payments[0];
        if (!paiement?.checkoutUrl) throw new ErreurCommande('indisponible');
        if (paiement.provider !== provider) throw new ErreurCommande('session-en-cours');
        return {
          kind: 'existant',
          provider: paiement.provider as PrestatairePaiement,
          checkoutUrl: paiement.checkoutUrl,
        };
      }

      const [utilisateur, adresse, panier] = await Promise.all([
        tx.user.findUnique({ where: { id: userId }, select: { isBlocked: true } }),
        tx.address.findFirst({
          where: { id: addressId, userId },
          include: { zone: true, region: { select: { availability: true } } },
        }),
        tx.cart.findUnique({
          where: { userId },
          include: {
            items: {
              include: { product: { include: { partner: true, flashSales: offreActive() } } },
            },
          },
        }),
      ]);
      if (
        !utilisateur ||
        utilisateur.isBlocked ||
        !adresse?.zone?.active ||
        adresse.zone.regionId !== adresse.regionId ||
        adresse.region.availability !== 'AVAILABLE'
      )
        throw new ErreurCommande('adresse');
      if (!panier?.items.length || panier.items.length > 100) throw new ErreurCommande('panier');

      const lignes = panier.items.map(({ product, quantity }) => {
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99)
          throw new ErreurCommande('panier');
        if (!estProduitPublic(product) || product.stock < quantity)
          throw new ErreurCommande('stock');
        if (
          product.partnerId &&
          (product.costPrice === null || product.costPrice > prixEffectif(product))
        ) {
          throw new ErreurCommande('indisponible');
        }
        return {
          product: { ...product, prixCatalogue: product.price, price: prixEffectif(product) },
          quantity,
        };
      });
      const subtotal = lignes.reduce(
        (sum, { product, quantity }) => sum + product.price * quantity,
        0,
      );
      if (sousTotalAffiche !== undefined && subtotal !== sousTotalAffiche)
        throw new ErreurCommande('prix-modifie');
      // Plus de minimum de commande au lancement (cadrage 1.2) : `minOrder` vaut
      // 0 partout, donc ce garde-fou ne bloque personne. On le garde malgré
      // tout — c'est la seule place où un seuil se vérifie, le jour où une zone
      // éloignée en redemanderait un depuis l'admin.
      if (!Number.isSafeInteger(subtotal) || subtotal < adresse.zone.minOrder)
        throw new ErreurCommande('minimum');
      // --- Réductions : points de fidélité puis code promo ------------------
      // Les deux se cumulent, mais la somme ne dépasse jamais le sous-total et
      // laisse au moins 1 FCFA à payer : un paiement mobile de 0 n'existe pas.
      // Le compte sert deux fois : le solde pour les points, le niveau pour un
      // code réservé à un palier. Une seule lecture suffit.
      const compteFidelite = await tx.loyaltyAccount.findUnique({
        where: { userId },
        select: { id: true, balance: true, tier: true },
      });

      if (pointsUtilises > 0) {
        if (
          !compteFidelite ||
          !utilisationPointsValide(
            pointsUtilises,
            compteFidelite.balance,
            subtotal,
            adresse.zone.fee,
          )
        ) {
          throw new ErreurCommande('points');
        }
      }
      const reductionPoints = reductionPourPoints(pointsUtilises);
      const pointsDebites = pointsConsommes(pointsUtilises);

      const codeNormalise = codePromo ? normaliserCodePromo(codePromo) : '';
      let promoId: string | null = null;
      let reductionPromo = 0;
      if (codeNormalise) {
        const promo = await tx.promoCode.findUnique({
          where: { code: codeNormalise },
          select: {
            id: true,
            code: true,
            percentOff: true,
            amountOff: true,
            minOrder: true,
            maxUses: true,
            usedCount: true,
            tierOnly: true,
            userId: true,
            startsAt: true,
            endsAt: true,
            active: true,
          },
        });
        const cible=promo?await tx.setting.findUnique({where:{key:'promo:'+promo.id}}):null
        const eligible=montantEligible(lignes,cible?.value??[])
        if(!eligible)throw new ErreurCommande('code-promo')
        const verdict = evaluerCodePromo(promo, {
          subtotal:eligible,
          userId,
          niveau: compteFidelite?.tier ?? 'BRONZE',
        });
        if (!verdict.ok) throw new ErreurCommande('code-promo');
        promoId = promo!.id;
        reductionPromo = verdict.reduction;
      }

      const reduction = Math.min(reductionPoints + reductionPromo, subtotal);
      const total = subtotal + adresse.zone.fee - reduction;
      if (!Number.isSafeInteger(total) || total <= 0 || total > 2_147_483_647)
        throw new ErreurCommande('panier');

      const partnerGroups = new Map<
        string,
        { amount: number; partnerAmount: number; margin: number }
      >();
      for (const { product, quantity } of lignes) {
        if (!product.partnerId) continue;
        const unitCost = product.costPrice!;
        const group = partnerGroups.get(product.partnerId) ?? {
          amount: 0,
          partnerAmount: 0,
          margin: 0,
        };
        group.amount += product.price * quantity;
        group.partnerAmount += partPartenaire(unitCost, quantity);
        group.margin += margeSenMarche(product.price, unitCost, quantity);
        partnerGroups.set(product.partnerId, group);
      }

      for (const { product, quantity } of lignes) {
        const reserve = await tx.product.updateMany({
          where: {
            id: product.id,
            price: product.prixCatalogue,
            stock: { gte: quantity },
            ...publicProductWhere(),
          },
          data: { stock: { decrement: quantity } },
        });
        if (reserve.count !== 1) throw new ErreurCommande('stock');
      }

      const orderNumber = numeroCommande();
      const order = await tx.order.create({
        data: {
          number: orderNumber,
          customerId: userId,
          addressId: adresse.id,
          subtotal,
          deliveryFee: adresse.zone.fee,
          discount: reduction,
          pointsUsed: pointsDebites,
          promoCodeId: promoId,
          total,
          slot: slot as Creneau,
          deliveryCode: String(randomInt(1000, 10_000)),
          expiresAt: new Date(Date.now() + configCommande.expirationPaiementMinutes * 60_000),
          items: {
            create: lignes.map(({ product, quantity }) => ({
              productId: product.id,
              name: product.name,
              unitPrice: product.price,
              unitCostPrice: product.costPrice,
              quantity,
            })),
          },
          partnerOrders: {
            create: [...partnerGroups].map(([partnerId, valeurs]) => ({ partnerId, ...valeurs })),
          },
          payments: { create: { provider, amount: total } },
          statusHistory: {
            create: {
              status: 'EN_ATTENTE_PAIEMENT',
              note: 'Commande créée, en attente du paiement.',
            },
          },
        },
        select: {
          id: true,
          number: true,
          total: true,
          payments: { select: { id: true }, take: 1 },
        },
      });
      return {
        kind: 'nouveau',
        provider,
        orderId: order.id,
        orderNumber: order.number,
        total: order.total,
        paymentId: order.payments[0]!.id,
      };
    });
  } catch (erreur) {
    if (erreur instanceof ErreurCommande) return erreur.reason;
    throw erreur;
  }
}

export async function annulerCommandePaiement(
  orderId: string,
  paymentId: string,
  statut: 'ECHEC' | 'EXPIRE',
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: orderId, status: 'EN_ATTENTE_PAIEMENT' },
      include: { items: { select: { productId: true, quantity: true } } },
    });
    if (!order) return false;
    const payment = await tx.payment.updateMany({
      where: { id: paymentId, status: 'INITIE' },
      data: { status: statut },
    });
    if (!payment.count) return false;
    const canceled = await tx.order.updateMany({
      where: { id: orderId, status: 'EN_ATTENTE_PAIEMENT' },
      data: { status: 'ANNULEE' },
    });
    if (!canceled.count) return false;
    await tx.orderStatusEvent.create({
      data: { orderId, status: 'ANNULEE', note: 'La session de paiement a échoué ou expiré.' },
    });
    for (const item of order.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      });
    }
    return true;
  });
}

class ErreurCommande extends Error {
  constructor(readonly reason: ErreurPaiement) {
    super(reason);
  }
}
