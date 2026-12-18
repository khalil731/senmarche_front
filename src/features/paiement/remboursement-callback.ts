import { lireStatutDeboursement } from '@/features/paiement/remboursement-paydunya';
import { finaliserRemboursement } from '@/features/paiement/remboursement-service';
import { prisma } from '@/lib/prisma';

/**
 * Fin de course d'un déboursement PayDunya (tâche 3.22).
 *
 * Le corps du callback n'est **jamais** la source de vérité, même signé : on y
 * lit seulement quel jeton regarder, puis on redemande l'état à PayDunya. C'est
 * la même règle que pour les paiements (règle n° 2) — un statut ne s'écrit pas
 * sur la foi d'un message reçu.
 */
export async function appliquerCallbackDeboursement(
  jeton: string,
): Promise<'traite' | 'en-cours' | 'echec' | 'introuvable' | 'indisponible'> {
  const remboursement = await prisma.refund.findFirst({
    where: { providerRef: jeton },
    select: { id: true, status: true },
  });
  if (!remboursement) return 'introuvable';
  if (remboursement.status === 'REUSSI') return 'traite';

  const statut = await lireStatutDeboursement(jeton);
  if (!statut.ok) return 'indisponible';

  if (statut.etat === 'success') {
    await finaliserRemboursement({
      refundId: remboursement.id,
      reference: jeton,
      brut: statut.brut,
    });
    return 'traite';
  }

  if (statut.etat === 'failed') {
    await prisma.refund.updateMany({
      where: { id: remboursement.id, providerRef: jeton, status: { not: 'REUSSI' } },
      data: {
        status: 'ECHEC',
        lastError: 'deboursement-echoue',
        rawPayload: JSON.parse(JSON.stringify(statut.brut)),
      },
    });
    return 'echec';
  }

  // created / pending / inconnu : rien ne change, et surtout aucun délai promis.
  await prisma.refund.updateMany({
    where: { id: remboursement.id, providerRef: jeton, status: { not: 'REUSSI' } },
    data: { status: 'EN_COURS', rawPayload: JSON.parse(JSON.stringify(statut.brut)) },
  });
  return 'en-cours';
}

/**
 * Reprise des remboursements qui n'ont pas de réponse finale (tâche 3.22).
 *
 * Un déboursement Orange Money peut rester « pending » : si le callback se perd
 * (réseau, redéploiement), plus rien ne viendrait le conclure. Cette reprise
 * relit chaque jeton en attente et écrit l'issue. Elle ne crée jamais de
 * nouveau virement — elle ne fait que lire et conclure.
 *
 * Les remboursements Wave n'y passent pas : leur réponse est immédiate.
 */
export async function reprendreRemboursementsEnAttente(limite = 25) {
  const enAttente = await prisma.refund.findMany({
    where: {
      status: { in: ['ENVOYE', 'EN_COURS'] },
      provider: { not: 'WAVE' },
      providerRef: { not: null },
    },
    select: { providerRef: true },
    orderBy: { createdAt: 'asc' },
    take: Math.min(Math.max(1, limite), 100),
  });

  const comptes = { traites: 0, enCours: 0, echecs: 0, indisponibles: 0 };
  for (const { providerRef } of enAttente) {
    if (!providerRef) continue;
    const resultat = await appliquerCallbackDeboursement(providerRef);
    if (resultat === 'traite') comptes.traites += 1;
    else if (resultat === 'echec') comptes.echecs += 1;
    else if (resultat === 'en-cours') comptes.enCours += 1;
    else comptes.indisponibles += 1;
  }
  return { examines: enAttente.length, ...comptes };
}
