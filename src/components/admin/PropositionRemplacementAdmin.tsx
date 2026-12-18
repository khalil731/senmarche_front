'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { proposerRemplacement } from '@/features/commandes/remplacement-action';
import { propositionRecevable } from '@/features/commandes/remplacement';

/**
 * Proposer un remplacement au client (tâche 3.20).
 *
 * Le formulaire applique la même règle que le serveur : pas plus cher, et pas
 * moins cher non plus sur une commande Wave, faute de remboursement partiel
 * chez ce prestataire. Le préparateur voit pourquoi avant de cliquer.
 */
export function PropositionRemplacementAdmin({
  orderItemId,
  prixOrigine,
  provider,
}: {
  orderItemId: string;
  prixOrigine: number;
  provider: string | null;
}) {
  const t = useTranslations('admin.remplacement');
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [name, setName] = useState('');
  const [unitPrice, setUnitPrice] = useState(prixOrigine);
  const [reason, setReason] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  const refus = provider ? propositionRecevable(provider, prixOrigine, unitPrice) : null;

  async function proposer() {
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await proposerRemplacement({
        orderItemId,
        productId: null,
        name,
        unitPrice,
        reason,
      });
      if (reponse.success) {
        setMessage(t('proposee'));
        setOuvert(false);
        router.refresh();
        return;
      }
      const connus = [
        'invalid',
        'forbidden',
        'introuvable',
        'etat',
        'deja-proposee',
        'non-paye',
        'plus-cher',
        'difference-non-remboursable',
        'produit-inconnu',
      ];
      setMessage(t(`erreurs.${connus.includes(reponse.reason) ? reponse.reason : 'erreur'}`));
    } catch {
      setMessage(t('erreurs.erreur'));
    } finally {
      setEnCours(false);
    }
  }

  if (!ouvert) {
    return (
      <p className="mt-2 flex items-center gap-2">
        <button data-confirmer=""
          type="button"
          onClick={() => setOuvert(true)}
          className="touch-48 inline-flex items-center rounded-pill border border-border px-4 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('proposer')}
        </button>
        <span role="status" aria-live="polite" className="text-xs font-semibold">
          {message}
        </span>
      </p>
    );
  }

  return (
    <div className="mt-2 rounded-card border border-border p-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <p>
          <label htmlFor={`nom-${orderItemId}`} className="text-xs font-semibold">
            {t('produitPropose')}
          </label>
          <input
            id={`nom-${orderItemId}`}
            value={name}
            onChange={(event) => setName(event.target.value.slice(0, 120))}
            className="touch-48 mt-1 w-full rounded-pill border border-border bg-background px-3"
          />
        </p>
        <p>
          <label htmlFor={`prix-${orderItemId}`} className="text-xs font-semibold">
            {t('prixPropose')}
          </label>
          <input
            id={`prix-${orderItemId}`}
            type="number"
            min={0}
            step={1}
            value={unitPrice}
            onChange={(event) => setUnitPrice(Math.max(0, Math.trunc(Number(event.target.value) || 0)))}
            className="touch-48 mt-1 w-full rounded-pill border border-border bg-background px-3 tabular-nums"
          />
        </p>
      </div>
      <p className="mt-2">
        <label htmlFor={`motif-${orderItemId}`} className="text-xs font-semibold">
          {t('motif')}
        </label>
        <input
          id={`motif-${orderItemId}`}
          value={reason}
          onChange={(event) => setReason(event.target.value.slice(0, 200))}
          className="touch-48 mt-1 w-full rounded-pill border border-border bg-background px-3"
        />
      </p>

      {refus ? <p className="mt-2 text-xs font-semibold">{t(`erreurs.${refus}`)}</p> : null}

      <div className="mt-3 flex flex-wrap gap-2">
        <button data-confirmer=""
          type="button"
          disabled={enCours || refus !== null || name.trim().length < 2 || reason.trim().length < 3}
          onClick={() => void proposer()}
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {enCours ? t('envoi') : t('envoyer')}
        </button>
        <button data-confirmer=""
          type="button"
          onClick={() => setOuvert(false)}
          className="touch-48 inline-flex items-center rounded-pill border border-border px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('renoncer')}
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 text-xs font-semibold">
        {message}
      </p>
    </div>
  );
}
