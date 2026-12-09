import { getRequestConfig } from 'next-intl/server';

import { localeParDefaut, locales, type Locale } from '@/config/site';

/**
 * Configuration next-intl côté serveur.
 *
 * Socle minimal du sprint 0 : la langue est figée sur le français, le temps que
 * la tâche 1.8 ajoute le segment `[locale]`, le sélecteur de langue et la
 * détection depuis le profil utilisateur. Les composants, eux, lisent déjà
 * leurs textes dans `src/messages/*.json` — rien à réécrire ensuite.
 */
export default getRequestConfig(async () => {
  const locale: Locale = localeParDefaut;

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});

/** Les langues servies par l'application (`fr` en référence, `wo` en second). */
export { locales, localeParDefaut };
