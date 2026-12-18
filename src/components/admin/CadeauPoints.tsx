'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { Gift } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { offrirPoints } from '@/features/admin/fidelite-action';

/**
 * Geste commercial : offrir des points (tâche 3.8).
 *
 * Le motif est obligatoire et part au journal. Le formulaire ne s'ouvre qu'au
 * clic : une liste de clients n'a pas à ressembler à un distributeur de cadeaux.
 */
export function CadeauPoints({ userId }: { userId: string }) {
  const t = useTranslations('admin.fidelite');
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [points, setPoints] = useState(100);
  const [motif, setMotif] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  async function offrir() {
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await offrirPoints({ userId, points, motif });
      if (reponse.success) {
        setMessage(t('offert'));
        setOuvert(false);
        setMotif('');
        router.refresh();
        return;
      }
      const connus = ['invalid', 'forbidden', 'introuvable'];
      setMessage(t(`erreurs.${connus.includes(reponse.reason) ? reponse.reason : 'erreur'}`));
    } catch {
      setMessage(t('erreurs.erreur'));
    } finally {
      setEnCours(false);
    }
  }

  if (!ouvert) {
    return (
      <span className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="touch-48 inline-flex items-center gap-2 rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Gift aria-hidden className="size-4" />
          {t('offrir')}
        </button>
        <span role="status" aria-live="polite" className="text-xs font-semibold">
          {message}
        </span>
      </span>
    );
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <label htmlFor={`points-${userId}`} className="sr-only">
        {t('pointsAOffrir')}
      </label>
      <input
        id={`points-${userId}`}
        type="number"
        min={1}
        max={10000}
        step={1}
        value={points}
        onChange={(event) => setPoints(Math.max(1, Math.trunc(Number(event.target.value) || 1)))}
        className="touch-48 w-24 rounded-pill border border-border bg-background px-3 tabular-nums"
      />
      <label htmlFor={`motif-${userId}`} className="sr-only">
        {t('motif')}
      </label>
      <input
        id={`motif-${userId}`}
        value={motif}
        onChange={(event) => setMotif(event.target.value.slice(0, 200))}
        placeholder={t('motif')}
        className="touch-48 min-w-40 rounded-pill border border-border bg-background px-3"
      />
      <button data-confirmer=""
        type="button"
        disabled={enCours || motif.trim().length < 3}
        onClick={() => void offrir()}
        className="touch-48 inline-flex items-center rounded-pill bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {enCours ? t('envoi') : t('confirmer')}
      </button>
      <button
        type="button"
        onClick={() => setOuvert(false)}
        className="touch-48 inline-flex items-center rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {t('renoncer')}
      </button>
    </span>
  );
}
