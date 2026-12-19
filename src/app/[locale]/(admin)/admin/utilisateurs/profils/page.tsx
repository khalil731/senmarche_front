import { notFound } from 'next/navigation';

import { ShieldCheck as PageIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Info } from '@/components/admin/Info';
import { OngletsUtilisateurs } from '@/components/admin/OngletsUtilisateurs';
import { Profils } from '@/components/admin/Profils';
import { rolesSection } from '@/features/admin/navigation';
import { standard } from '@/features/admin/permissions';
import { profils } from '@/features/admin/profils';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

/**
 * Profils d'accès des agents (sous-onglet de Utilisateurs) : chaque profil
 * regroupe des actions autorisées, puis s'affecte à un compte Agent terrain
 * depuis l'onglet Comptes.
 *
 * Même garde que la liste des comptes ; en plus, un agent à droits limités
 * (`permissions` renseignées) ne gère jamais les profils, comme avant la
 * séparation en deux pages.
 */
export default async function PageProfilsAdmin({
  params,
}: PageProps<'/[locale]/admin/utilisateurs/profils'>) {
  const { locale } = await params;
  const acteur = await requireRole(rolesSection('utilisateurs'), locale, 'utilisateurs');
  if (acteur.permissions) notFound();

  const superAdmin = acteur.roles.includes('SUPER_ADMIN');
  const [t, liste] = await Promise.all([
    getTranslations('admin.utilisateurs'),
    profils().then((tous) => tous.filter((p) => superAdmin || p.actions.every(standard))),
  ]);

  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {t('titre')}
        </h1>
      </header>
      <OngletsUtilisateurs actif="profils" profils />
      <Info texte={t('aideProfils')} />
      <Profils liste={liste} superAdmin={superAdmin} />
    </div>
  );
}
