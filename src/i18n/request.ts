import { hasLocale } from 'next-intl';
import { notFound } from 'next/navigation';
import { locale as rootLocale } from 'next/root-params';
import { getRequestConfig } from 'next-intl/server';

import { localeParDefaut, locales } from '@/config/site';
import { routing } from '@/i18n/routing';

/**
 * Configuration next-intl côté serveur.
 *
 * Le segment de route est la source de vérité. Toute valeur inconnue retombe
 * sur la langue de référence, le français.
 */
export default getRequestConfig(async ({ locale: localeExplicite }) => {
  const demande = localeExplicite ?? (await rootLocale());
  if (!hasLocale(routing.locales, demande)) notFound();

  return {
    locale: demande,
    messages: (await import(`../messages/${demande}.json`)).default,
  };
});

/** Les langues servies par l'application (`fr` en référence, `wo` en second). */
export { locales, localeParDefaut };
