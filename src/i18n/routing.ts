import { defineRouting } from 'next-intl/routing';

import { localeParDefaut, locales } from '@/config/site';

export const routing = defineRouting({
  locales,
  defaultLocale: localeParDefaut,
  localePrefix: 'always',
});
