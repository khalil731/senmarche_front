import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';

import { NextIntlClientProvider } from 'next-intl';
import { getLocale } from 'next-intl/server';

import { PreferencesMouvement } from '@/components/motion/PreferencesMouvement';
import { site } from '@/config/site';

import './globals.css';

// Polices servies depuis le repo (et non next/font/google) : le build ne doit
// dépendre d'aucun accès réseau à fonts.googleapis.com. Ce sont les fichiers
// variables sous-ensemble latin que Google renvoyait déjà, licence SIL OFL
// (voir fonts/OFL.txt). Axe wght disponible : 200 → 800.
const bricolage = localFont({
  src: './fonts/bricolage-grotesque-latin.woff2',
  variable: '--font-bricolage',
  weight: '600 800',
  display: 'swap',
});

const jakarta = localFont({
  src: './fonts/plus-jakarta-sans-latin.woff2',
  variable: '--font-jakarta',
  weight: '400 800',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: `${site.nom} — ${site.promesse}`,
    template: `%s · ${site.nom}`,
  },
  description: site.accroche,
  applicationName: site.nom,
};

export const viewport: Viewport = {
  themeColor: '#0b6e4f',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const locale = await getLocale();

  return (
    // data-universe / data-gender pilotent les 4 thèmes (src/styles/tokens.css).
    // L'univers est réaligné sur la section courante par <UniversSelonRoute />.
    // Le genre viendra du profil utilisateur en sprint 2 ; « x » = neutre.
    <html
      lang={locale}
      data-universe="marche"
      data-gender="x"
      className={`${bricolage.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* Économie de données → data-motion="reduced" sur <html>, d'où toutes
            les animations se taisent (règle n° 8). */}
        <PreferencesMouvement />

        {/* Les composants clients (barre basse, recherche) lisent leurs textes
            via `useTranslations` : sans ce fournisseur, ils n'ont pas de
            contexte et toute la page tombe. */}
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
