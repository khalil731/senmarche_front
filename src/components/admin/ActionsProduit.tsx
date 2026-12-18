'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { ajusterStock, basculerPublicationProduit } from '@/features/admin/produits-action';

/**
 * Deux gestes du quotidien sur une fiche : le stock et la mise en ligne (3.4).
 *
 * Le stock se corrige depuis la liste, sans ouvrir la fiche : au marché, on
 * constate une rupture et on la saisit. La publication n'apparaît qu'aux rôles
 * qui en ont le droit (règle n° 13).
 */
export function ActionsProduit({
  id,
  stock,
  publie,
  peutPublier,
  peutStock = true,
}: {
  id: string;
  stock: number;
  publie: boolean;
  peutPublier: boolean;
  peutStock?: boolean;
}) {
  const t = useTranslations('admin.produit');
  const router = useRouter();
  const [valeur, setValeur] = useState(stock);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  async function executer(action: () => Promise<{ success: boolean }>) {
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await action();
      setMessage(reponse.success ? t('fait') : t('erreurs.erreur'));
      if (reponse.success) router.refresh();
    } catch {
      setMessage(t('erreurs.erreur'));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      {peutStock && (
        <>
          <label htmlFor={`stock-${id}`} className="sr-only">
            {t('stock')}
          </label>
          <input
            id={`stock-${id}`}
            type="number"
            min={0}
            step={1}
            value={valeur}
            onChange={(event) =>
              setValeur(Math.max(0, Math.trunc(Number(event.target.value) || 0)))
            }
            className="touch-48 w-24 rounded-pill border border-border bg-background px-3 tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          />
          <button
            data-confirmer=""
            type="button"
            disabled={enCours || valeur === stock}
            onClick={() => void executer(() => ajusterStock({ id, stock: valeur }))}
            className="touch-48 inline-flex items-center rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
          >
            {t('majStock')}
          </button>
        </>
      )}{' '}
      {peutPublier ? (
        <button
          data-confirmer=""
          type="button"
          disabled={enCours}
          onClick={() => void executer(() => basculerPublicationProduit({ id }))}
          className="touch-48 inline-flex items-center rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
        >
          {publie ? t('depublier') : t('publier')}
        </button>
      ) : null}
      <span role="status" aria-live="polite" className="text-xs font-semibold">
        {message}
      </span>
    </span>
  );
}
