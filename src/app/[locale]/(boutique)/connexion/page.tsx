import { Suspense } from 'react';
import { ComptesTest } from '@/components/auth/ComptesTest';
import { getLocale } from 'next-intl/server';

import { ConnexionForm } from '@/components/auth/ConnexionForm';
import { getPathname } from '@/i18n/navigation';

export default async function PageConnexion() {
  const locale = await getLocale();
  const googleConfigure = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return (
    <div className="login"><div className="loginPhoto"/><div>
      <Suspense fallback={null}>
        <ComptesTest />
      </Suspense>
      <ConnexionForm
        googleCallbackUrl={googleConfigure ? getPathname({ locale, href: '/bienvenue' }) : ''}
      />
    </div></div>
  );
}
