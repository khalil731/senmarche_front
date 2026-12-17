import createMiddleware from 'next-intl/middleware';

import { routing } from '@/i18n/routing';

/**
 * Proxy (ex-middleware) de next-intl : préfixe les URL par la locale.
 *
 * Il DOIT vivre à côté du dossier `app` — donc dans `src/`, pas à la racine du
 * dépôt : à la racine, Next ne le charge pas et `/` renvoie 404 au lieu de
 * rediriger vers `/fr`. Vérifié le 17 déc. 2026.
 */
export default createMiddleware(routing);

export const config = {
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
