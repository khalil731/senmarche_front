import { affectation } from '@/features/admin/profils';
import type { Metadata } from 'next';

import { NavigationAdmin } from '@/components/admin/NavigationAdmin';
import { ROLES_DASHBOARD } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';

/** Le dashboard dépend de la session : jamais de coquille préparée au build. */
export const instant = false;

/** Rien de tout cela n'a à finir dans un index de moteur de recherche. */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/**
 * Habillage de l'administration (tâche 3.1).
 *
 * Ni barre basse, ni bouton WhatsApp, ni pied de page boutique : c'est un outil
 * de travail, pas une vitrine. La garde est posée **ici**, donc aucune page
 * enfant ne peut s'afficher sans rôle — et chacune reposera quand même la
 * question avec ses propres rôles (`rolesSection()`), parce qu'un layout ne
 * protège pas une Server Action.
 */
export default async function LayoutAdmin({ children, params }: LayoutProps<'/[locale]/admin'>) {
  const { locale } = await params;
  const acteur = await requireRole(ROLES_DASHBOARD, locale);

  return (
    <div className="gestion flex min-h-full flex-col md:flex-row">
      <NavigationAdmin
        profil={acteur.roles.includes('AGENT') ? await affectation(acteur.id) : null}
        roles={acteur.roles}
      />
      <main id="contenu" className="min-w-0 flex-1 bg-soft/40 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
