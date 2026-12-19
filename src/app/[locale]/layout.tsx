import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';

import { NextIntlClientProvider } from 'next-intl';
import { notFound } from 'next/navigation';

import { PreferencesMouvement } from '@/components/motion/PreferencesMouvement';
import { Revelation } from '@/components/motion/Revelation';
import { locales, site } from '@/config/site';

import '../globals.css';
import { Suspense } from 'react';
import { espace } from '@/features/auth/espace';
import { Confirmations } from '@/components/layout/Confirmations';
import { Retour } from '@/components/layout/Retour';

// Polices servies depuis le repo (et non next/font/google) : le build ne doit
// dépendre d'aucun accès réseau à fonts.googleapis.com. Ce sont les fichiers
// variables sous-ensemble latin que Google renvoyait déjà, licence SIL OFL
// (voir fonts/OFL.txt). Axe wght disponible : 200 → 800.
const bricolage = localFont({
  src: '../fonts/bricolage-grotesque-latin.woff2',
  variable: '--font-bricolage',
  weight: '600 800',
  display: 'swap',
});

const jakarta = localFont({
  src: '../fonts/plus-jakarta-sans-latin.woff2',
  variable: '--font-jakarta',
  weight: '400 800',
  display: 'swap',
});

export async function generateMetadata({ params }: LayoutProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params;
  if (!locales.includes(locale as (typeof locales)[number])) notFound();
  const textes = (await import(`../../messages/${locale}.json`)).default.metadata;

  return {
    title: { default: `${site.nom} — ${textes.promesse}`, template: textes.modeleTitre },
    description: textes.description,
    applicationName: site.nom,
  };
}

export const viewport: Viewport = {
  themeColor: '#0b6e4f',
  width: 'device-width',
  initialScale: 1,
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function RootLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  if (!locales.includes(locale as (typeof locales)[number])) notFound();
  const messages = (await import(`../../messages/${locale}.json`)).default;

  return (
    // data-universe / data-gender pilotent les 4 thèmes (src/styles/tokens.css).
    // L'univers est réaligné sur la section courante par <UniversSelonRoute />.
    // Le genre viendra du profil utilisateur en sprint 2 ; « x » = neutre.
    <html
      lang={locale}
      // L'intro et les révélations posent leurs attributs sur <html> avant React.
      suppressHydrationWarning
      data-universe="marche"
      data-gender="x"
      className={`${bricolage.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* Économie de données → data-motion="reduced" sur <html>, d'où toutes
            les animations se taisent (règle n° 8). */}
        <PreferencesMouvement />
        <Revelation />

        {/* Les composants clients (barre basse, recherche) lisent leurs textes
            via `useTranslations` : sans ce fournisseur, ils n'ont pas de
            contexte et toute la page tombe. */}
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Confirmations />
          <Suspense fallback={null}>
            <Session />
          </Suspense>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}

async function Session() {
  return <Retour user={await espace()} />;
}
