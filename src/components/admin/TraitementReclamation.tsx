'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { traiterReclamation } from '@/features/admin/reclamations-action';

/** Décision du gestionnaire sur une réclamation (tâche 3.21). */
export function TraitementReclamation({ claimId }: { claimId: string }) {
  const t = useTranslations('admin.reclamations');
  const router = useRouter();
  const [statut, setStatut] = useState<'EN_EXAMEN' | 'ACCEPTEE' | 'REFUSEE'>('EN_EXAMEN');
  const [resolution, setResolution] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  async function enregistrer() {
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await traiterReclamation({ claimId, statut, resolution });
      if (reponse.success) {
        setMessage(t('enregistree'));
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

  return (
    <div className="mt-4 border-t border-border pt-4">
      <div className="flex flex-wrap gap-2">
        <label htmlFor={`statut-${claimId}`} className="sr-only">
          {t('decision')}
        </label>
        <select
          id={`statut-${claimId}`}
          value={statut}
          onChange={(event) =>
            setStatut(event.target.value as 'EN_EXAMEN' | 'ACCEPTEE' | 'REFUSEE')
          }
          className="touch-48 rounded-pill border border-border bg-background px-4"
        >
          <option value="EN_EXAMEN">{t('statuts.EN_EXAMEN')}</option>
          <option value="ACCEPTEE">{t('statuts.ACCEPTEE')}</option>
          <option value="REFUSEE">{t('statuts.REFUSEE')}</option>
        </select>
        <label htmlFor={`resolution-${claimId}`} className="sr-only">
          {t('resolution')}
        </label>
        <input
          id={`resolution-${claimId}`}
          value={resolution}
          onChange={(event) => setResolution(event.target.value.slice(0, 300))}
          placeholder={t('resolution')}
          className="touch-48 min-w-48 flex-1 rounded-pill border border-border bg-background px-4"
        />
        <button data-confirmer=""
          type="button"
          disabled={enCours || resolution.trim().length < 3}
          onClick={() => void enregistrer()}
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {enCours ? t('envoi') : t('enregistrer')}
        </button>
      </div>
      <p role="status" aria-live="polite" className="mt-2 text-sm font-semibold">
        {message}
      </p>
    </div>
  );
}
