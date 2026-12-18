import { mailConfigure } from '@/lib/mail';
import { Suspense } from 'react';

import { getLocale } from 'next-intl/server';

import { ComptesTest } from '@/components/auth/ComptesTest';
import { ConnexionForm } from '@/components/auth/ConnexionForm';
import { cheminDeSuite } from '@/features/auth/suite';
import { espace } from '@/features/auth/espace';
import { getPathname, redirect } from '@/i18n/navigation';

/** Page bloquante : elle redirige selon la session avant tout rendu. */
export const instant = false;

/**
 * Connexion. Une personne déjà connectée n'a rien à faire ici : elle part
 * vers la page qu'elle voulait (`?suite=/panier`), sinon vers son espace —
 * le compte pour un client, le tableau de bord ou la tournée pour l'équipe.
 * Le formulaire revient lui-même ici après la vérification du code, pour
 * que ce soit le serveur, qui connaît les rôles, qui choisisse la page.
 */
export default async function PageConnexion({ searchParams }: PageProps<'/[locale]/connexion'>) {
  const [locale, requete, utilisateur] = await Promise.all([getLocale(), searchParams, espace()]);
  const suite = cheminDeSuite(requete.suite);

  if (utilisateur) {
    const href =
      utilisateur.lien === '/compte' && !utilisateur.nom
        ? '/bienvenue'
        : utilisateur.lien === '/compte'
          ? (suite ?? '/compte')
          : (suite ?? utilisateur.lien);
    return redirect({ href, locale });
  }

  const googleConfigure = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return (
    <div className="login">
      <div className="loginPhoto" />
      <div>
        <Suspense fallback={null}>
          <ComptesTest />
        </Suspense>
        <ConnexionForm
          suite={suite}
          emailDisponible={mailConfigure()}
          smsDisponible={
            Boolean(process.env.SMS_API_CLIENT_ID && process.env.SMS_API_CLIENT_SECRET) ||
            Boolean(process.env.RECETTE_CODES)
          }
          googleCallbackUrl={googleConfigure ? getPathname({ locale, href: '/connexion' }) : ''}
        />
      </div>
    </div>
  );
}
