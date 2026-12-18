import { Info } from '@/components/admin/Info';
import { UsersRound as PageIcon } from 'lucide-react';
import { Profils, Evenement } from '@/components/admin/Profils';
import { prisma } from '@/lib/prisma';
import { standard } from '@/features/admin/permissions';
import { modele, profils } from '@/features/admin/profils';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { FormulaireCompte } from '@/components/admin/FormulaireCompte';
import { LigneUtilisateur } from '@/components/admin/LigneUtilisateur';
import { rolesSection } from '@/features/admin/navigation';
import { ROLES_ATTRIBUABLES, rolesAttribuables } from '@/features/admin/roles-attribution';
import { listerUtilisateurs } from '@/features/admin/utilisateurs';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PageUtilisateursAdmin({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/utilisateurs'>) {
  const [{ locale }, filtres] = await Promise.all([params, searchParams]);
  const acteur = await requireRole(rolesSection('utilisateurs'), locale, 'utilisateurs');

  const roleBrut = Array.isArray(filtres.role) ? filtres.role[0] : filtres.role;
  const role = (ROLES_ATTRIBUABLES as readonly string[]).includes(String(roleBrut))
    ? String(roleBrut)
    : undefined;
  const recherche = typeof filtres.q === 'string' ? filtres.q : undefined;
  const bloques = filtres.bloques === '1';
  const page = Number(Array.isArray(filtres.page) ? filtres.page[0] : filtres.page);

  const [t, resultat] = await Promise.all([
    getTranslations('admin.utilisateurs'),
    listerUtilisateurs({
      recherche,
      role,
      bloques,
      page: Number.isInteger(page) ? page : 1,
    }),
  ]);

  const superAdmin = acteur.roles.includes('SUPER_ADMIN');
  const liste = (await profils()).filter((p) => superAdmin || p.actions.every(standard));
  const agents = await prisma.setting.findMany({
    where: { key: { in: resultat.utilisateurs.map((u) => 'agent:' + u.id) } },
  });
  const affectations = new Map(agents.map((a) => [a.key, modele.parse(a.value).nom]));
  const modifiables = acteur.permissions ? ['CLIENT', 'LIVREUR'] : rolesAttribuables(acteur.roles);

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
        <PageIcon className="pageIcon" aria-hidden />
        {t('titre')}
      </h1>
      <Info texte="Créez un profil, puis choisissez Agent terrain lors de la création du compte. Un livreur se connecte avec le numéro enregistré par l’administrateur. Un blocage révoque les sessions ouvertes." />
      <p className="mt-1 text-sm text-muted-foreground">
        {t('compteur', { nombre: resultat.total })}
      </p>

      {(!acteur.permissions || acteur.permissions.includes('evenement')) && <Evenement />}
      {!acteur.permissions && <Profils liste={liste} superAdmin={superAdmin} />}
      {(!acteur.permissions || acteur.permissions.includes('creerCompte')) && (
        <FormulaireCompte profils={liste} rolesPossibles={modifiables} />
      )}

      <form action="" className="mt-5 flex flex-wrap gap-2">
        <label htmlFor="recherche-utilisateur" className="sr-only">
          {t('rechercheLabel')}
        </label>
        <input
          id="recherche-utilisateur"
          name="q"
          defaultValue={recherche ?? ''}
          placeholder={t('recherchePlaceholder')}
          className="touch-48 flex-[1_1_100%] sm:flex-[1_1_14rem] rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <label htmlFor="filtre-role" className="sr-only">
          {t('filtreRole')}
        </label>
        <select
          id="filtre-role"
          name="role"
          defaultValue={role ?? ''}
          className="touch-48 rounded-pill border border-border bg-background px-4"
        >
          <option value="">{t('tousRoles')}</option>
          {ROLES_ATTRIBUABLES.map((valeur) => (
            <option key={valeur} value={valeur}>
              {t(`roles.${valeur}`)}
            </option>
          ))}
        </select>
        <label className="touch-48 flex items-center gap-2 rounded-pill border border-border px-4 text-sm font-semibold">
          <input
            type="checkbox"
            name="bloques"
            value="1"
            defaultChecked={bloques}
            className="size-5 accent-primary"
          />
          {t('filtreBloques')}
        </label>
        <button
          type="submit"
          className="touch-48 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('filtrer')}
        </button>
      </form>

      {resultat.utilisateurs.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucun')}
        </p>
      ) : (
        <ul className="mt-5 space-y-2">
          {resultat.utilisateurs.map((utilisateur) => (
            <LigneUtilisateur
              permissions={acteur.permissions}
              actuel={affectations.get('agent:' + utilisateur.id)}
              profils={liste}
              key={utilisateur.id}
              utilisateur={{
                id: utilisateur.id,
                nom:
                  [utilisateur.firstName, utilisateur.lastName].filter(Boolean).join(' ') ||
                  utilisateur.phone ||
                  utilisateur.id,
                phone: utilisateur.phone ?? '',
                phoneVerified: utilisateur.phoneVerified,
                roles: utilisateur.roles,
                isBlocked: utilisateur.isBlocked,
                commandes: utilisateur._count.orders,
              }}
              modifiables={modifiables}
              estMoi={utilisateur.id === acteur.id}
            />
          ))}
        </ul>
      )}

      {resultat.pages > 1 ? (
        <nav aria-label={t('pagination')} className="mt-6 flex items-center gap-3">
          {resultat.page > 1 ? (
            <Link
              href={{
                pathname: '/admin/utilisateurs',
                query: {
                  ...(recherche ? { q: recherche } : {}),
                  ...(role ? { role } : {}),
                  ...(bloques ? { bloques: '1' } : {}),
                  page: resultat.page - 1,
                },
              }}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-4 font-semibold"
            >
              {t('precedente')}
            </Link>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {t('pageCourante', { page: resultat.page, total: resultat.pages })}
          </p>
          {resultat.page < resultat.pages ? (
            <Link
              href={{
                pathname: '/admin/utilisateurs',
                query: {
                  ...(recherche ? { q: recherche } : {}),
                  ...(role ? { role } : {}),
                  ...(bloques ? { bloques: '1' } : {}),
                  page: resultat.page + 1,
                },
              }}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-4 font-semibold"
            >
              {t('suivante')}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
