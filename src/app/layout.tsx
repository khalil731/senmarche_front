import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';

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

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    // data-universe / data-gender pilotent les 4 thèmes (src/styles/tokens.css).
    // Le genre viendra du profil utilisateur en sprint 2 ; « x » = neutre.
    <html
      lang="fr"
      data-universe="marche"
      data-gender="x"
      className={`${bricolage.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
