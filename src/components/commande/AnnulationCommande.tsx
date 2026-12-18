'use client';

import { useEffect, useState } from 'react';

import { CircleX } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { annulerMaCommande } from '@/features/commandes/annulation-action';

/**
 * Annulation par le client, avec compte à rebours (tâche 3.19).
 *
 * Les secondes restantes viennent du serveur : l'horloge du téléphone ne sert
 * qu'à les décompter à l'écran. À zéro, le bouton disparaît, et le serveur
 * refuserait de toute façon.
 *
 * Deux temps avant d'annuler : un clic ouvre la confirmation, un second
 * confirme. Annuler est irréversible, et le doigt glisse vite sur un téléphone.
 */
export function AnnulationCommande({
  numero,
  secondesRestantes,
}: {
  numero: string;
  secondesRestantes: number;
}) {
  const t = useTranslations('annulation');
  const [restant, setRestant] = useState(secondesRestantes);
  const [confirme, setConfirme] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [resultat, setResultat] = useState<'aucun' | 'rembourse' | 'en-cours' | 'echec'>('aucun');

  useEffect(() => {
    if (restant <= 0) return;
    const minuterie = setInterval(() => setRestant((valeur) => Math.max(0, valeur - 1)), 1000);
    return () => clearInterval(minuterie);
  }, [restant]);

  if (resultat === 'rembourse' || resultat === 'en-cours') {
    return (
      <div role="status" aria-live="polite" className="mt-6 rounded-card bg-soft p-5">
        <p className="font-display text-lg font-bold">{t('faiteTitre')}</p>
        <p className="mt-1 text-muted-foreground">
          {resultat === 'en-cours' ? t('faiteEnCours') : t('faiteTexte')}
        </p>
      </div>
    );
  }

  if (restant <= 0) return null;

  const minutes = Math.floor(restant / 60);
  const secondes = restant % 60;

  async function annuler() {
    setEnCours(true);
    try {
      const reponse = await annulerMaCommande({ numero });
      setResultat(reponse.success ? reponse.etat : 'echec');
    } catch {
      setResultat('echec');
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="mt-6 rounded-card border border-border bg-background p-5">
      <h2 className="font-display text-lg font-bold">{t('titre')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('explication')}</p>
      <p aria-live="off" className="mt-2 text-sm font-semibold tabular-nums">
        {t('restant', { minutes, secondes: String(secondes).padStart(2, '0') })}
      </p>

      {confirme ? (
        <div className="mt-4 flex flex-wrap gap-3">
          <button data-confirmer=""
            type="button"
            onClick={() => void annuler()}
            disabled={enCours}
            className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <CircleX aria-hidden className="size-5" />
            {enCours ? t('enCours') : t('confirmer')}
          </button>
          <button
            type="button"
            onClick={() => setConfirme(false)}
            disabled={enCours}
            className="touch-48 inline-flex items-center rounded-pill border border-border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('renoncer')}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirme(true)}
          className="touch-48 mt-4 inline-flex items-center gap-2 rounded-pill border border-border px-5 font-semibold hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <CircleX aria-hidden className="size-5" />
          {t('bouton')}
        </button>
      )}

      <p role="status" aria-live="polite" className="mt-3 text-sm font-semibold">
        {resultat === 'echec' ? t('echec') : null}
      </p>
    </div>
  );
}
