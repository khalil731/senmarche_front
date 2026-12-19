import { Info } from '@/components/admin/Info';
import { simple } from '@/features/admin/periode';
import { History as PageIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { listerJournal } from '@/features/admin/journal';
import { rolesSection } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PageJournalAdmin({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/journal'>) {
  const [{ locale }, filtres] = await Promise.all([params, searchParams]);
  await requireRole(rolesSection('journal'), locale, 'journal');

  const action = typeof filtres.action === 'string' ? filtres.action : undefined;
  const page = Number(Array.isArray(filtres.page) ? filtres.page[0] : filtres.page);

  const filt = {
    debut: simple(filtres.debut),
    fin: simple(filtres.fin),
    q: simple(filtres.q),
    role: simple(filtres.role),
  };
  const [t, resultat] = await Promise.all([
    getTranslations('admin.journal'),
    listerJournal({ ...filt, action, page: Number.isInteger(page) ? page : 1 }),
  ]);

  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {t('titre')}
        </h1>
      </header>
      <Info texte="Recherchez un nom ou un téléphone. Les dates sont incluses et les heures sont celles de Dakar. Le rôle affiché correspond au rôle actuel du compte." />
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitre')}</p>

      <form action="" className="filtres">
        <label>
          Du
          <input type="date" name="debut" defaultValue={filt.debut} />
        </label>
        <label>
          Au
          <input type="date" name="fin" defaultValue={filt.fin} />
        </label>
        <label>
          Personne
          <input type="search" placeholder="Nom ou téléphone" name="q" defaultValue={filt.q} />
        </label>
        <label>
          Rôle actuel
          <select name="role" defaultValue={filt.role}>
            <option value="">Tous</option>
            {resultat.roles.map((r) => (
              <option key={r} value={r}>
                {titre(r)}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor="filtre-action" className="sr-only">
          {t('filtreAction')}
        </label>
        <select
          id="filtre-action"
          name="action"
          defaultValue={action ?? ''}
          className="touch-48 rounded-pill border border-border bg-background px-4"
        >
          <option value="">{t('toutesActions')}</option>
          {resultat.actions.map((valeur) => (
            <option key={valeur} value={valeur}>
              {titre(valeur)}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="touch-48 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('filtrer')}
        </button>
        <a href={'/' + locale + '/admin/journal'}>Réinitialiser</a>
      </form>

      {resultat.lignes.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucune')}
        </p>
      ) : (
        <ol className="mt-5 space-y-2">
          {resultat.lignes.map((ligne) => (
            <li key={ligne.id} className="rounded-card border border-border bg-background p-4">
              <p className="text-sm text-muted-foreground">
                {ligne.createdAt.toLocaleString('fr-FR', { timeZone: 'UTC' })} ·{' '}
                {ligne.user.name || ligne.user.firstName || 'Compte'} {ligne.user.lastName} ·{' '}
                {ligne.user.roles.map(titre).join(', ')}
              </p>
              <h3 className="my-1 font-bold">
                {titre(ligne.action)} ·{' '}
                {resultat.noms.get(ligne.entityId ?? '') ??
                  (ligne.entity === 'Profil' ? ligne.entityId : titre(ligne.entity))}
              </h3>
              {ligne.diff && typeof ligne.diff === 'object' && (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(ligne.diff)
                    .filter(
                      ([k, v]) =>
                        !k.toLowerCase().endsWith('id') &&
                        k !== 'telephone' &&
                        v !== null &&
                        (!v || typeof v !== 'object' || Array.isArray(v)),
                    )
                    .map(([k, v]) => (
                      <span key={k} className="rounded-xl bg-soft px-3 py-1 text-sm wrap-anywhere">
                        {titre(k)} ·{' '}
                        {typeof v === 'boolean'
                          ? v
                            ? 'Oui'
                            : 'Non'
                          : Array.isArray(v)
                            ? v.map((x) => titre(String(x))).join(', ')
                            : typeof v === 'number'
                              ? v.toLocaleString('fr-FR') +
                                (['price', 'prix', 'ancien'].includes(k) ? ' F CFA' : '')
                              : titre(String(v))}
                      </span>
                    ))}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}

      {resultat.pages > 1 ? (
        <nav aria-label={t('pagination')} className="mt-6 flex items-center gap-3">
          {resultat.page > 1 ? (
            <Link
              href={{
                pathname: '/admin/journal',
                query: { ...filt, ...(action ? { action } : {}), page: resultat.page - 1 },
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
                pathname: '/admin/journal',
                query: { ...filt, ...(action ? { action } : {}), page: resultat.page + 1 },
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

const labels: Record<string, string> = {
  // Actions
  AFFECTATION_LIVREUR: 'Livreur affecté',
  ANNONCE_PUBLIEE: 'Annonce publiée',
  ANNONCE_RETIREE: 'Annonce retirée',
  BAREME_MODIFIE: 'Barème de fidélité modifié',
  CADEAU_ADMIN: 'Points offerts',
  COMPTE_BLOQUE: 'Compte bloqué',
  COMPTE_CREE: 'Compte créé',
  COMPTE_DEBLOQUE: 'Compte débloqué',
  FLASH_CREEE: 'Vente flash créée',
  FLASH_MODIFIEE: 'Vente flash modifiée',
  LIVRAISON_CONFIRMEE: 'Livraison confirmée',
  PLAT_CREE: 'Plat créé',
  PLAT_MODIFIE: 'Plat modifié',
  POINTS_OFFERTS: 'Points offerts',
  PRIX_MODIFIE: 'Prix modifié',
  PRODUIT_CREE: 'Produit créé',
  PRODUIT_MODIFIE: 'Produit modifié',
  PRODUIT_PUBLICATION: 'Changement de publication',
  PROFIL_CREE: 'Profil créé',
  PROFIL_MODIFIE: 'Profil modifié',
  PROFIL_SUPPRIME: 'Profil supprimé',
  PROMO_BASCULEE: 'Code promo activé ou suspendu',
  PROMO_CREEE: 'Code promo créé',
  PROMO_MODIFIEE: 'Code promo modifié',
  RECLAMATION_TRAITEE: 'Réclamation traitée',
  REMBOURSEMENT: 'Remboursement',
  REMPLACEMENT_ACCEPTE: 'Remplacement accepté',
  REMPLACEMENT_EXPIRE: 'Remplacement expiré',
  REMPLACEMENT_PROPOSE: 'Remplacement proposé',
  REMPLACEMENT_REFUSE: 'Remplacement refusé',
  ROLES_MODIFIES: 'Accès modifiés',
  STATUT_COMMANDE: 'Statut de commande modifié',
  STOCK_AJUSTE: 'Stock ajusté',
  // Valeurs
  ARCHIVE: 'Archivé',
  BROUILLON: 'Brouillon',
  PUBLIE: 'Publié',
  EN_ATTENTE_PAIEMENT: 'En attente de paiement',
  EN_ATTENTE_VALIDATION: 'En attente de validation',
  EN_PREPARATION: 'En préparation',
  EN_LIVRAISON: 'En livraison',
  EN_COURS: 'En cours',
  EN_EXAMEN: 'En examen',
  ORANGE_MONEY: 'Orange Money',
  // Champs
  actions: 'Droits',
  active: 'Actif',
  ancien: 'Ancien prix',
  apres: 'Après',
  avant: 'Avant',
  code: 'Code',
  de: 'Avant',
  ingredients: 'Ingrédients',
  motif: 'Motif',
  nom: 'Nom',
  note: 'Note',
  points: 'Points',
  price: 'Prix',
  prix: 'Prix',
  resolution: 'Résolution',
  roles: 'Rôles',
  slug: 'Référence',
  status: 'État',
  statut: 'Statut',
  stock: 'Stock',
  title: 'Titre',
  vers: 'Après',
  // Entités et rôles
  Annonce: 'Annonce',
  Claim: 'Réclamation',
  Dish: 'Plat',
  FlashSale: 'Vente flash',
  Order: 'Commande',
  OrderItem: 'Article de commande',
  Product: 'Produit',
  Profil: 'Profil',
  PromoCode: 'Code promo',
  User: 'Compte',
  SUPER_ADMIN: 'Super administrateur',
  ADMIN: 'Administrateur',
  AGENT: 'Agent terrain',
  CLIENT: 'Client',
  GESTIONNAIRE: 'Gestionnaire',
  LIVREUR: 'Livreur',
  VENDEUR: 'Vendeur',
};
function titre(v: string) {
  return (
    labels[v] ??
    (v.includes('_') || v === v.toUpperCase()
      ? v.slice(0, 1) + v.slice(1).replaceAll('_', ' ').toLowerCase()
      : v)
  );
}
