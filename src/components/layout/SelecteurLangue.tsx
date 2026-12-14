'use client';

import { Suspense } from 'react';

import { Languages } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

import type { Locale } from '@/config/site';
import { usePathname, useRouter } from '@/i18n/navigation';

/** Bascule de langue en gardant la page et ses paramètres dans l'URL. */
export function SelecteurLangue({ locale }: { locale: Locale }) {
  return (
    <Suspense fallback={<LanguePlaceholder locale={locale} />}>
      <BoutonLangue locale={locale} />
    </Suspense>
  );
}

function LanguePlaceholder({ locale }: { locale: Locale }) {
  return (
    <span
      aria-hidden="true"
      className="touch-48 flex shrink-0 items-center justify-center gap-1 rounded-pill px-2 text-sm font-bold text-foreground"
    >
      <Languages aria-hidden className="size-4" />
      {locale === 'fr' ? 'EN' : 'FR'}
    </span>
  );
}

function BoutonLangue({ locale }: { locale: Locale }) {
  const t = useTranslations('navigation');
  const cible = locale === 'fr' ? 'en' : 'fr';
  const nomCible = cible === 'en' ? t('nomAnglais') : t('nomFrancais');
  const chemin = usePathname();
  const recherche = useSearchParams();
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        const query = recherche.toString();
        router.replace(`${chemin}${query ? `?${query}` : ''}`, { locale: cible });
      }}
      aria-label={t('changerLangue', { langue: nomCible })}
      className="touch-48 flex shrink-0 items-center justify-center gap-1 rounded-pill px-2 text-sm font-bold text-foreground hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <Languages aria-hidden className="size-4" />
      <span aria-hidden="true">{cible.toUpperCase()}</span>
    </button>
  );
}
