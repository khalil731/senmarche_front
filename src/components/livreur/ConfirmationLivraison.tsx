'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { CheckCircle2, KeyRound } from 'lucide-react';

import { confirmerLivraison } from '@/features/livreur/livraison-action';

/**
 * Saisie du code de remise (tâche 3.10).
 *
 * Clavier numérique, champ large, un seul bouton : le livreur est debout, le
 * client attend. Le code n'est jamais comparé ici — c'est le serveur qui sait.
 */
export function ConfirmationLivraison({ orderId }: { orderId: string }) {
  const t = useTranslations('livreur');
  const router = useRouter();
  const [code, setCode] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState(false);

  async function confirmer() {
    setEnCours(true);
    setMessage('');
    setErreur(false);
    try {
      const reponse = await confirmerLivraison({ orderId, code });
      if (reponse.success) {
        setMessage(t('confirmee'));
        router.refresh();
        return;
      }
      setErreur(true);
      setMessage(t(`erreurs.${reponse.reason}`));
    } catch {
      setErreur(true);
      setMessage(t('erreurs.invalid'));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-primary/30 bg-soft/60 p-4">
      <label
        htmlFor={`code-${orderId}`}
        className="flex items-center gap-2 text-sm font-bold text-primary"
      >
        <KeyRound aria-hidden className="size-4" />
        {t('codeLabel')}
      </label>
      <p className="mt-1 text-xs text-muted-foreground">{t('codeAide')}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <input
          id={`code-${orderId}`}
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 4))}
          className="touch-48 w-32 rounded-pill border border-border bg-background px-4 text-center font-display text-xl tracking-[0.3em] tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        {/* Pas de fenêtre de confirmation : le code saisi est déjà la confirmation. */}
        <button
          type="button"
          disabled={enCours || code.length !== 4}
          onClick={() => void confirmer()}
          className="touch-48 inline-flex flex-1 items-center justify-center gap-2 rounded-pill bg-primary px-6 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50"
        >
          <CheckCircle2 aria-hidden className="size-5" />
          {enCours ? t('envoi') : t('confirmer')}
        </button>
      </div>
      {message ? (
        <p
          role={erreur ? 'alert' : 'status'}
          className={`mt-2 text-sm font-semibold ${erreur ? 'text-piment' : 'text-primary'}`}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
