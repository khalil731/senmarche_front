'use client';

import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useLocale } from 'next-intl';
import { useTranslations } from 'next-intl';
import { annoncer } from '@/components/layout/annonces';
import { authClient } from '@/lib/auth-client';

/**
 * `vouvoiement` : vrai dans les espaces du personnel (tableau de bord,
 * livreur), qui vouvoient ; le parcours client tutoie.
 */
export function BoutonDeconnexion({ vouvoiement = false }: { vouvoiement?: boolean }) {
  const t = useTranslations('profil');
  const tc = useTranslations('confirmation');
  const locale = useLocale();
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState(false);
  const suffixe = vouvoiement ? 'Vous' : '';

  async function deconnecter() {
    setEnCours(true);
    setErreur(false);
    try {
      const resultat = await authClient.signOut();
      if (resultat.error) {
        setErreur(true);
        return;
      }
      window.localStorage.removeItem('senmarche:genre');
      annoncer({ cle: 'deconnexion' });
      window.location.replace('/' + locale);
    } catch {
      setErreur(true);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div>
      <button
        data-confirmer={tc(`deconnexion${suffixe}`)}
        data-confirmer-titre={tc(`deconnexionTitre${suffixe}`)}
        data-confirmer-bouton={tc('deconnexionBouton')}
        data-danger=""
        type="button"
        onClick={() => void deconnecter()}
        disabled={enCours}
        className="touch-48 inline-flex items-center gap-2 rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
      >
        <LogOut size={17} aria-hidden />
        {enCours ? t('deconnexionEnCours') : t('deconnexion')}
      </button>
      {erreur ? (
        <p role="alert" className="mt-2 max-w-48 text-sm font-semibold text-piment">
          {t(`deconnexionErreur${suffixe}`)}
        </p>
      ) : null}
    </div>
  );
}
