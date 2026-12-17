'use client';

import { useEffect, useState } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { repondreRemplacement } from '@/features/commandes/remplacement-action';
import { formatFcfa } from '@/lib/money';

/**
 * Le client accepte ou refuse un remplacement (tâche 3.20, décision 2.4).
 *
 * Les deux boutons ont le même poids visuel : refuser n'est pas une faute. Le
 * compte à rebours vient du serveur, et à zéro les boutons disparaissent — la
 * ligne sera retirée, pas remplacée.
 */
export function PropositionRemplacement({
  replacementId,
  ligne,
  quantite,
  prixOrigine,
  nomPropose,
  prixPropose,
  motif,
  secondesRestantes,
}: {
  replacementId: string;
  ligne: string;
  quantite: number;
  prixOrigine: number;
  nomPropose: string;
  prixPropose: number;
  motif: string;
  secondesRestantes: number;
}) {
  const t = useTranslations('remplacement');
  const router = useRouter();
  const [restant, setRestant] = useState(secondesRestantes);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (restant <= 0) return;
    const minuteur = window.setInterval(() => setRestant((valeur) => Math.max(0, valeur - 1)), 1000);
    return () => window.clearInterval(minuteur);
  }, [restant]);

  async function repondre(accepte: boolean) {
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await repondreRemplacement({ replacementId, accepte });
      if (reponse.success) {
        setMessage(accepte ? t('accepte') : t('refuse'));
        router.refresh();
        return;
      }
      const connus = ['invalid', 'non-connecte', 'introuvable', 'delai-depasse'];
      setMessage(t(`erreurs.${connus.includes(reponse.reason) ? reponse.reason : 'erreur'}`));
    } catch {
      setMessage(t('erreurs.erreur'));
    } finally {
      setEnCours(false);
    }
  }

  const minutes = Math.floor(restant / 60);
  const secondes = restant % 60;

  return (
    <div className="mt-6 rounded-card border border-primary bg-soft p-5">
      <h2 className="font-display text-lg font-bold">{t('titre')}</h2>
      <p className="mt-2 text-sm">
        {t('indisponible', { produit: ligne, quantite })} {motif}
      </p>
      <p className="mt-3 text-sm">
        {t('propose', {
          produit: nomPropose,
          prix: formatFcfa(prixPropose),
          prixOrigine: formatFcfa(prixOrigine),
        })}
      </p>
      <p className="mt-2 text-sm font-semibold tabular-nums">
        {t('tempsRestant', { minutes, secondes: String(secondes).padStart(2, '0') })}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{t('sansReponse')}</p>

      {restant > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={enCours}
            onClick={() => void repondre(true)}
            className="touch-48 inline-flex items-center rounded-pill bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('accepter')}
          </button>
          <button
            type="button"
            disabled={enCours}
            onClick={() => void repondre(false)}
            className="touch-48 inline-flex items-center rounded-pill border border-border bg-background px-6 font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('refuser')}
          </button>
        </div>
      ) : null}

      <p role="status" aria-live="polite" className="mt-2 text-sm font-semibold">
        {message}
      </p>
    </div>
  );
}
