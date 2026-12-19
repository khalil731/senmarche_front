import { Info } from '@/components/admin/Info';
import { ClipboardList as PageIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import {
  FILTRES_COMMANDES,
  estFiltreCommandes,
  listerCommandesAdmin,
} from '@/features/admin/commandes';
import { rolesSection } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';
import { formatFcfa } from '@/lib/money';

export const instant = false;

export default async function PageCommandesAdmin({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/commandes'>) {
  const [{ locale }, filtres] = await Promise.all([params, searchParams]);
  await requireRole(rolesSection('commandes'), locale, 'commandes');

  const statutBrut = Array.isArray(filtres.statut) ? filtres.statut[0] : filtres.statut;
  const statut = estFiltreCommandes(statutBrut) ? statutBrut : undefined;
  const recherche = typeof filtres.q === 'string' ? filtres.q : undefined;
  const page = Number(Array.isArray(filtres.page) ? filtres.page[0] : filtres.page);

  const [t, tStatuts, resultat] = await Promise.all([
    getTranslations('admin'),
    getTranslations('suiviCommande.statuts'),
    listerCommandesAdmin({ statut, recherche, page: Number.isInteger(page) ? page : 1 }),
  ]);

  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {t('sections.commandes')}
        </h1>
      </header>
      <Info texte="Ouvrez la commande pour suivre son traitement, vérifier son paiement et affecter un livreur." />
      <p className="mt-1 text-sm text-muted-foreground">
        {t('commandes.compteur', { nombre: resultat.total })}
      </p>

      <form action="" className="mt-5 flex flex-wrap gap-2">
        {statut ? <input type="hidden" name="statut" value={statut} /> : null}
        <label htmlFor="recherche-commande" className="sr-only">
          {t('commandes.rechercheLabel')}
        </label>
        <input
          id="recherche-commande"
          name="q"
          defaultValue={recherche ?? ''}
          placeholder={t('commandes.recherchePlaceholder')}
          className="touch-48 flex-[1_1_100%] rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-[1_1_14rem]"
        />
        <button
          type="submit"
          className="touch-48 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('commandes.rechercher')}
        </button>
      </form>

      <nav
        aria-label={t('commandes.filtres')}
        className="defile mt-4 flex gap-2 overflow-x-auto pb-1"
      >
        <Link
          href="/admin/commandes"
          aria-current={statut ? undefined : 'page'}
          className={`touch-48 inline-flex shrink-0 items-center rounded-pill border px-4 text-sm font-semibold ${statut ? 'border-border' : 'border-primary bg-soft'}`}
        >
          {t('commandes.toutes')}
        </Link>
        {FILTRES_COMMANDES.map((valeur) => (
          <Link
            key={valeur}
            href={{ pathname: '/admin/commandes', query: { statut: valeur } }}
            aria-current={statut === valeur ? 'page' : undefined}
            className={`touch-48 inline-flex shrink-0 items-center rounded-pill border px-4 text-sm font-semibold ${statut === valeur ? 'border-primary bg-soft' : 'border-border'}`}
          >
            {tStatuts(valeur)}
          </Link>
        ))}
      </nav>

      {resultat.commandes.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('commandes.aucune')}
        </p>
      ) : (
        <ul className="mt-5 space-y-2">
          {resultat.commandes.map((commande) => (
            <li key={commande.id}>
              <Link
                href={`/admin/commandes/${commande.id}`}
                className="grid gap-2 rounded-card border border-border bg-background p-4 hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:grid-cols-[10rem_1fr_auto] sm:items-center"
              >
                <span>
                  <span className="block font-display font-bold">{commande.number}</span>
                  <span className="block text-xs text-muted-foreground">
                    {commande.createdAt.toISOString().slice(0, 16).replace('T', ' ')}
                  </span>
                </span>
                <span className="text-sm">
                  <span className="block font-semibold">{tStatuts(commande.status)}</span>
                  <span className="block text-muted-foreground">
                    {commande.customer.firstName ?? '—'} · {commande.address.district} ·{' '}
                    {t('commandes.articles', { nombre: commande._count.items })}
                    {commande.courier?.firstName
                      ? ` · ${t('commandes.livreur', { nom: commande.courier.firstName })}`
                      : ''}
                  </span>
                </span>
                <strong className="justify-self-start tabular-nums sm:justify-self-end">
                  {formatFcfa(commande.total)}
                </strong>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {resultat.pages > 1 ? (
        <nav aria-label={t('commandes.pagination')} className="mt-6 flex items-center gap-3">
          {resultat.page > 1 ? (
            <Link
              href={{
                pathname: '/admin/commandes',
                query: {
                  ...(statut ? { statut } : {}),
                  ...(recherche ? { q: recherche } : {}),
                  page: resultat.page - 1,
                },
              }}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-4 font-semibold"
            >
              {t('commandes.precedente')}
            </Link>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {t('commandes.pageCourante', { page: resultat.page, total: resultat.pages })}
          </p>
          {resultat.page < resultat.pages ? (
            <Link
              href={{
                pathname: '/admin/commandes',
                query: {
                  ...(statut ? { statut } : {}),
                  ...(recherche ? { q: recherche } : {}),
                  page: resultat.page + 1,
                },
              }}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-4 font-semibold"
            >
              {t('commandes.suivante')}
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
