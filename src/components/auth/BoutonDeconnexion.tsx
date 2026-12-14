'use client';

import { useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { authClient } from '@/lib/auth-client';

export function BoutonDeconnexion() {
  const t = useTranslations('profil');
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState(false);

  async function deconnecter() {
    setEnCours(true);
    setErreur(false);
    try {
      const resultat = await authClient.signOut();
      if (resultat.error) {
        setErreur(true);
        return;
      }
      router.replace('/');
      router.refresh();
    } catch {
      setErreur(true);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => void deconnecter()}
        disabled={enCours}
        className="touch-48 rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
      >
        {enCours ? t('deconnexionEnCours') : t('deconnexion')}
      </button>
      {erreur ? <p role="alert" className="mt-2 max-w-48 text-sm font-semibold text-piment">{t('deconnexionErreur')}</p> : null}
    </div>
  );
}
