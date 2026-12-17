import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { ActionsProduit } from '@/components/admin/ActionsProduit';
import { rolesSection } from '@/features/admin/navigation';
import { STATUTS_PRODUIT } from '@/features/admin/produit';
import { listerProduitsAdmin } from '@/features/admin/produits';
import { ROLES_ADMIN, aLeRole } from '@/features/auth/roles';
import { requireRole } from '@/features/auth/roles-serveur';
import { formatFcfa } from '@/lib/money';

export const instant = false;

export default async function PageProduitsAdmin({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/produits'>) {
  const [{ locale }, filtres] = await Promise.all([params, searchParams]);
  const acteur = await requireRole(rolesSection('produits'), locale);

  const statutBrut = Array.isArray(filtres.statut) ? filtres.statut[0] : filtres.statut;
  const statut = (STATUTS_PRODUIT as readonly string[]).includes(String(statutBrut))
    ? String(statutBrut)
    : undefined;
  const recherche = typeof filtres.q === 'string' ? filtres.q : undefined;
  const rupture = filtres.rupture === '1';
  const page = Number(Array.isArray(filtres.page) ? filtres.page[0] : filtres.page);

  const [t, resultat] = await Promise.all([
    getTranslations('admin.produit'),
    listerProduitsAdmin({
      statut,
      recherche,
      rupture,
      page: Number.isInteger(page) ? page : 1,
    }),
  ]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{t('titreListe')}</h1>
        <Link
          href="/admin/produits/nouveau"
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('nouveau')}
        </Link>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">{t('compteur', { nombre: resultat.total })}</p>

      <form action="" className="mt-5 flex flex-wrap gap-2">
        <label htmlFor="recherche-produit" className="sr-only">
          {t('rechercheLabel')}
        </label>
        <input
          id="recherche-produit"
          name="q"
          defaultValue={recherche ?? ''}
          placeholder={t('recherchePlaceholder')}
          className="touch-48 min-w-56 flex-1 rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <label className="touch-48 flex items-center gap-2 rounded-pill border border-border px-4 text-sm font-semibold">
          <input type="checkbox" name="rupture" value="1" defaultChecked={rupture} className="size-5 accent-primary" />
          {t('filtreRupture')}
        </label>
        <button
          type="submit"
          className="touch-48 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('filtrer')}
        </button>
      </form>

      {resultat.produits.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucun')}
        </p>
      ) : (
        <ul className="mt-5 space-y-2">
          {resultat.produits.map((produit) => (
            <li
              key={produit.id}
              className="grid gap-3 rounded-card border border-border bg-background p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center"
            >
              <span className="min-w-0">
                <Link
                  href={`/admin/produits/${produit.id}`}
                  className="font-display font-bold hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  {produit.name}
                </Link>
                <span className="block text-xs text-muted-foreground">
                  {produit.category.name} · {t(`statuts.${produit.status}`)}
                  {produit.partner ? ` · ${produit.partner.name}` : ''}
                  {produit.partner && produit.partner.status !== 'VALIDE'
                    ? ` · ${t('fournisseurNonValide')}`
                    : ''}
                </span>
              </span>
              <span className="text-sm tabular-nums">
                {formatFcfa(produit.price)} · {t('stockCourt', { nombre: produit.stock })}
              </span>
              <ActionsProduit
                id={produit.id}
                stock={produit.stock}
                publie={produit.status === 'PUBLIE'}
                peutPublier={aLeRole(acteur.roles, ROLES_ADMIN)}
              />
            </li>
          ))}
        </ul>
      )}

      {resultat.pages > 1 ? (
        <nav aria-label={t('pagination')} className="mt-6 flex items-center gap-3">
          {resultat.page > 1 ? (
            <Link
              href={{
                pathname: '/admin/produits',
                query: {
                  ...(recherche ? { q: recherche } : {}),
                  ...(rupture ? { rupture: '1' } : {}),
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
                pathname: '/admin/produits',
                query: {
                  ...(recherche ? { q: recherche } : {}),
                  ...(rupture ? { rupture: '1' } : {}),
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
