import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { ROLES_ESPACE_LIVREUR } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Espace livreur (tâche 3.10).
 *
 * Groupe de routes à part : un livreur n'a ni barre de navigation boutique, ni
 * accès au dashboard. L'écran est pensé pour un téléphone tenu d'une main, en
 * pleine rue — gros boutons, peu de texte.
 */
export default async function LayoutLivreur({
  children,
  params,
}: LayoutProps<'/[locale]/livreur'>) {
  const { locale } = await params;
  await requireRole(ROLES_ESPACE_LIVREUR, locale);
  const t = await getTranslations('livreur');

  return (
    <div className="tournee flex min-h-full flex-1 flex-col">
      <header className="border-b border-border bg-background px-4 py-4">
        <p className="font-display text-lg font-extrabold">{t('titre')}</p>
      </header>
      <main id="contenu" className="flex-1 px-4 py-5">
        {children}
      </main>
    </div>
  );
}
