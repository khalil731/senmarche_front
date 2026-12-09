import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google';

import { site } from '@/config/site';

import './globals.css';

const bricolage = Bricolage_Grotesque({
  variable: '--font-bricolage',
  subsets: ['latin'],
  weight: ['600', '800'],
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  variable: '--font-jakarta',
  subsets: ['latin'],
  weight: ['400', '600', '800'],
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
