import { verifierHashPayDunya } from '@/features/paiement/paydunya';
import { appliquerCallbackDeboursement } from '@/features/paiement/remboursement-callback';

/**
 * Retour de PayDunya sur un déboursement de remboursement (tâche 3.22).
 *
 * PayDunya exige une `callback_url` joignable pour autoriser la transaction ;
 * c'est par ici qu'arrive le statut final d'un virement resté « en cours ».
 * Le corps porte un `hash` qui est le SHA-512 de notre clé maîtresse : la même
 * preuve d'origine que l'IPN de paiement, vérifiée en temps constant.
 *
 * La route ne décide rien : elle authentifie, puis le service relit le statut
 * **auprès de PayDunya** avant d'écrire quoi que ce soit — le corps reçu ne
 * sert qu'à savoir quel jeton regarder.
 */
export async function POST(request: Request) {
  const corps = await request.text();
  if (corps.length > 64_000) return new Response('Payload too large', { status: 413 });

  let evenement: Record<string, unknown> | null = null;
  try {
    const objet: unknown = JSON.parse(corps);
    if (typeof objet === 'object' && objet !== null) evenement = objet as Record<string, unknown>;
  } catch {
    // PayDunya poste parfois en formulaire : on retente en lecture de champs.
    const parametres = new URLSearchParams(corps);
    if (parametres.has('hash')) evenement = Object.fromEntries(parametres.entries());
  }
  if (!evenement) return new Response('Invalid payload', { status: 400 });

  if (!verifierHashPayDunya(evenement.hash)) {
    return new Response('Invalid refund notification', { status: 401 });
  }
  const jeton = typeof evenement.token === 'string' ? evenement.token : null;
  if (!jeton || jeton.length > 255) {
    return new Response('Missing disbursement token', { status: 400 });
  }

  const resultat = await appliquerCallbackDeboursement(jeton);
  if (resultat === 'introuvable') return new Response('Unknown refund', { status: 404 });
  if (resultat === 'indisponible') return new Response('Refund check unavailable', { status: 503 });
  return Response.json({ ok: true });
}
