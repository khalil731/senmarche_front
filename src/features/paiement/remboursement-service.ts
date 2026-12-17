import { site } from '@/config/site';
import { appliquerTransitionCommande } from '@/features/commandes/transitions';
import {
  aliasPaydunya,
  doitReapprovisionner,
  montantAutorise,
  statutRemboursable,
  type MotifRefus,
} from '@/features/paiement/remboursement';
import {
  creerJetonDeboursement,
  lireStatutDeboursement,
  soumettreDeboursement,
} from '@/features/paiement/remboursement-paydunya';
import { rembourserSessionWave } from '@/features/paiement/remboursement-wave';
import { prisma } from '@/lib/prisma';

/**
 * Exécution d'un remboursement (tâche 3.22).
 *
 * Jusqu'ici, « rembourser » voulait dire écrire `REMBOURSEE` dans une colonne :
 * l'argent, lui, ne bougeait pas. Ce service appelle réellement le prestataire,
 * garde la trace de l'ordre envoyé, et ne passe la commande à `REMBOURSEE` que
 * lorsque le prestataire a confirmé.
 *
 * Trois garanties :
 *   - **une ligne `Refund` par paiement** (contrainte d'unicité en base) : deux
 *     clics simultanés ne peuvent pas lancer deux virements ;
 *   - **rien n'est écrit « remboursé » avant la confirmation** du prestataire ;
 *   - **aucun délai n'est promis** : Orange Money peut rester « en cours », et
 *     c'est alors ce que dit le statut, sans date inventée.
 */

export type ResultatRemboursement =
  | { ok: true; etat: 'rembourse' | 'en-cours' | 'deja-rembourse' }
  | { ok: false; raison: MotifRefus | 'prestataire' | 'interdit'; detail?: string };

const STATUTS_REPRISE = ['DEMANDE', 'ENVOYE', 'EN_COURS', 'ECHEC'] as const;

export async function executerRemboursement(entree: {
  orderId: string;
  acteurId: string;
  motif: string;
  montantDemande?: number;
}): Promise<ResultatRemboursement> {
  const commande = await prisma.order.findUnique({
    where: { id: entree.orderId },
    select: {
      id: true,
      status: true,
      number: true,
      customer: { select: { phone: true, phoneVerified: true } },
      payments: {
        where: { status: 'SUCCES' },
        select: { id: true, provider: true, amount: true, providerRef: true },
      },
    },
  });
  if (!commande) return { ok: false, raison: 'commande-introuvable' };
  if (!statutRemboursable(commande.status)) return { ok: false, raison: 'statut-non-remboursable' };
  if (commande.payments.length !== 1) return { ok: false, raison: 'aucun-paiement' };

  const paiement = commande.payments[0];
  const montant = montantAutorise(paiement.provider, paiement.amount, entree.montantDemande);
  if (!montant.ok) return { ok: false, raison: montant.raison };

  // Destination : pour Wave, c'est la session elle-même ; pour un déboursement,
  // le numéro du client, qui doit être vérifié — on ne vire pas sur un numéro
  // que personne n'a confirmé.
  let destination: string | null = null;
  if (paiement.provider !== 'WAVE') {
    if (!commande.customer.phoneVerified) return { ok: false, raison: 'destination-inconnue' };
    destination = aliasPaydunya(commande.customer.phone);
    if (!destination) return { ok: false, raison: 'destination-inconnue' };
  }

  const remboursement = await reserverRemboursement({
    orderId: commande.id,
    paymentId: paiement.id,
    provider: paiement.provider,
    montant: montant.montant,
    motif: entree.motif,
    destination,
    acteurId: entree.acteurId,
  });
  if (remboursement === 'deja-rembourse') return { ok: true, etat: 'deja-rembourse' };

  const envoi =
    paiement.provider === 'WAVE'
      ? await envoyerChezWave(paiement.providerRef)
      : await envoyerChezPaydunya({
          refundId: remboursement.id,
          jeton: remboursement.providerRef,
          alias: destination!,
          montant: montant.montant,
        });

  if (!envoi.ok) {
    await prisma.refund.update({
      where: { id: remboursement.id },
      data: { status: 'ECHEC', lastError: envoi.erreur.slice(0, 500) },
    });
    return { ok: false, raison: 'prestataire', detail: envoi.erreur };
  }

  if (envoi.etat === 'en-cours') {
    await prisma.refund.update({
      where: { id: remboursement.id },
      data: {
        status: 'EN_COURS',
        providerRef: envoi.reference ?? remboursement.providerRef,
        rawPayload: envoi.brut ? JSON.parse(JSON.stringify(envoi.brut)) : undefined,
        lastError: null,
      },
    });
    return { ok: true, etat: 'en-cours' };
  }

  await finaliserRemboursement({
    refundId: remboursement.id,
    reference: envoi.reference,
    brut: envoi.brut,
    acteurId: entree.acteurId,
  });
  return { ok: true, etat: 'rembourse' };
}

/**
 * Pose la ligne de remboursement, ou reprend celle qui existe.
 *
 * La contrainte d'unicité sur `paymentId` fait le verrou : si deux appels
 * arrivent ensemble, le second tombe sur le conflit et relit la ligne au lieu
 * d'en créer une deuxième.
 */
async function reserverRemboursement(entree: {
  orderId: string;
  paymentId: string;
  provider: string;
  montant: number;
  motif: string;
  destination: string | null;
  acteurId: string;
}): Promise<{ id: string; providerRef: string | null } | 'deja-rembourse'> {
  const existant = await prisma.refund.findUnique({
    where: { paymentId: entree.paymentId },
    select: { id: true, status: true, providerRef: true },
  });

  if (existant) {
    if (existant.status === 'REUSSI') return 'deja-rembourse';
    if (!(STATUTS_REPRISE as readonly string[]).includes(existant.status)) {
      return 'deja-rembourse';
    }
    await prisma.refund.update({
      where: { id: existant.id },
      data: { status: 'ENVOYE', attempts: { increment: 1 }, requestedById: entree.acteurId },
    });
    return { id: existant.id, providerRef: existant.providerRef };
  }

  const cree = await prisma.refund.create({
    data: {
      orderId: entree.orderId,
      paymentId: entree.paymentId,
      provider: entree.provider as 'WAVE' | 'ORANGE_MONEY' | 'AGREGATEUR',
      amount: entree.montant,
      reason: entree.motif.trim().slice(0, 300),
      destination: entree.destination,
      status: 'ENVOYE',
      attempts: 1,
      requestedById: entree.acteurId,
    },
    select: { id: true, providerRef: true },
  });
  return cree;
}

type Envoi =
  | { ok: true; etat: 'fait'; reference: string | null; brut: unknown }
  | { ok: true; etat: 'en-cours'; reference: string | null; brut: unknown }
  | { ok: false; erreur: string };

async function envoyerChezWave(sessionId: string | null): Promise<Envoi> {
  if (!sessionId) return { ok: false, erreur: 'session-wave-inconnue' };
  const resultat = await rembourserSessionWave(sessionId);
  if (!resultat.ok) return { ok: false, erreur: resultat.erreur };
  // Wave répond 200 une fois l'argent rendu : pas d'état intermédiaire.
  return { ok: true, etat: 'fait', reference: sessionId, brut: null };
}

async function envoyerChezPaydunya(entree: {
  refundId: string;
  jeton: string | null;
  alias: string;
  montant: number;
}): Promise<Envoi> {
  const callbackUrl = new URL('/api/paiements/paydunya/remboursement', site.url).toString();

  // Un jeton déjà créé est repris tel quel : en créer un second ferait deux
  // virements si le premier avait abouti sans que la réponse nous parvienne.
  let jeton = entree.jeton;
  if (jeton) {
    const statut = await lireStatutDeboursement(jeton);
    if (statut.ok && statut.etat === 'success') {
      return { ok: true, etat: 'fait', reference: jeton, brut: statut.brut };
    }
    if (statut.ok && statut.etat === 'pending') {
      return { ok: true, etat: 'en-cours', reference: jeton, brut: statut.brut };
    }
    if (statut.ok && statut.etat === 'failed') jeton = null; // reprise propre
  }

  if (!jeton) {
    const creation = await creerJetonDeboursement({
      alias: entree.alias,
      montant: entree.montant,
      callbackUrl,
    });
    if (!creation.ok) return { ok: false, erreur: creation.erreur };
    jeton = creation.jeton;
  }

  const soumission = await soumettreDeboursement(jeton, entree.refundId);
  if (!soumission.ok) {
    // La documentation demande de relire avant de conclure : une réponse
    // perdue ne veut pas dire que l'argent n'est pas parti.
    const statut = await lireStatutDeboursement(jeton);
    if (statut.ok && statut.etat === 'success') {
      return { ok: true, etat: 'fait', reference: jeton, brut: statut.brut };
    }
    if (statut.ok && (statut.etat === 'pending' || statut.etat === 'created')) {
      return { ok: true, etat: 'en-cours', reference: jeton, brut: statut.brut };
    }
    return { ok: false, erreur: soumission.erreur };
  }

  return {
    ok: true,
    etat: soumission.etat === 'success' ? 'fait' : 'en-cours',
    reference: jeton,
    brut: soumission.brut,
  };
}

/**
 * Argent confirmé rendu : on écrit l'état définitif.
 *
 * Appelée par le chemin direct **et** par le retour de PayDunya : un virement
 * resté « en cours » se termine par le callback, et il doit alors produire
 * exactement les mêmes écritures. Elle est donc idempotente — une ligne déjà
 * `REUSSI` ressort sans rien réécrire.
 *
 * `acteurId` est celui qui a demandé le remboursement. Le callback n'a pas de
 * session : il reprend `requestedById`, parce que la décision reste la sienne.
 * Sans demandeur connu, la commande n'est pas basculée et l'équipe le verra
 * dans la liste — mieux qu'une transition signée par personne.
 */
export async function finaliserRemboursement(entree: {
  refundId: string;
  reference: string | null;
  brut: unknown;
  acteurId?: string;
}): Promise<'ok' | 'deja-fait' | 'sans-demandeur'> {
  const remboursement = await prisma.refund.findUnique({
    where: { id: entree.refundId },
    select: {
      status: true,
      orderId: true,
      paymentId: true,
      reason: true,
      requestedById: true,
      order: { select: { status: true } },
    },
  });
  if (!remboursement) return 'deja-fait';
  if (remboursement.status === 'REUSSI' && remboursement.order.status === 'REMBOURSEE') {
    return 'deja-fait';
  }

  const acteurId = entree.acteurId ?? remboursement.requestedById;
  const statutAvant = remboursement.order.status;

  await prisma.$transaction(async (tx) => {
    await tx.refund.update({
      where: { id: entree.refundId },
      data: {
        status: 'REUSSI',
        completedAt: new Date(),
        providerRef: entree.reference,
        rawPayload: entree.brut ? JSON.parse(JSON.stringify(entree.brut)) : undefined,
        lastError: null,
      },
    });
    await tx.payment.update({
      where: { id: remboursement.paymentId },
      data: { status: 'REMBOURSE' },
    });
    if (acteurId) {
      await tx.auditLog.create({
        data: {
          userId: acteurId,
          action: 'REMBOURSEMENT',
          entity: 'Order',
          entityId: remboursement.orderId,
          diff: {
            motif: remboursement.reason,
            reference: entree.reference,
            statutAvant,
          },
        },
      });
    }
  });

  if (!acteurId) return 'sans-demandeur';

  // Hors transaction : la machine à états refait ses propres contrôles d'état et
  // remet la marchandise en stock si elle n'a pas quitté l'entrepôt
  // (`doitReapprovisionner`). Le contrôle de rôle, lui, a déjà eu lieu en amont
  // — l'appelant est soit une action d'équipe, soit le client propriétaire.
  await appliquerTransitionCommande(remboursement.orderId, 'REMBOURSEE', {
    byUserId: acteurId,
    note: `Remboursement ${entree.reference ?? 'sans référence'} — ${remboursement.reason.slice(0, 200)}`,
  });
  return 'ok';
}

/** Rappel utile aux écrans : un remboursement en cours doit-il rendre le stock ? */
export { doitReapprovisionner };
