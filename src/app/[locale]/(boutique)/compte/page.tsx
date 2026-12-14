import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { Link, redirect } from '@/i18n/navigation';
import { GestionAdresses } from '@/components/account/GestionAdresses';
import { ProfilClient } from '@/components/account/ProfilClient';
import { RecommanderCommande } from '@/components/account/RecommanderCommande';
import { BoutonDeconnexion } from '@/components/auth/BoutonDeconnexion';
import { estProduitPublic } from '@/features/catalog/visibility';
import { auth } from '@/lib/auth';
import { formatFcfa } from '@/lib/money';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function PageCompte({ params }: PageProps<'/[locale]/compte'>) {
  const [{ locale }, session] = await Promise.all([
    params,
    auth.api.getSession({ headers: await headers() }),
  ]);
  if (!session) return redirect({ href: '/connexion', locale });

  const [utilisateur, regions, adresses, commandes] = await Promise.all([
    prisma.user.findFirst({
      where: { id: session.user.id, isBlocked: false },
      select: {
        firstName: true,
        gender: true,
        locale: true,
        preferredRegionId: true,
        phone: true,
        email: true,
      },
    }),
    prisma.region.findMany({
      select: {
        id: true,
        name: true,
        availability: true,
        zones: {
          where: { active: true },
          select: { id: true, name: true, fee: true },
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    }),
    prisma.address.findMany({
      where: { userId: session.user.id },
      include: {
        region: { select: { name: true } },
        zone: { select: { name: true } },
        _count: { select: { orders: true } },
      },
      orderBy: [{ isDefault: 'desc' }, { label: 'asc' }],
    }),
    prisma.order.findMany({
      where: { customerId: session.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        number: true,
        status: true,
        total: true,
        createdAt: true,
        items: {
          select: {
            quantity: true,
            product: {
              select: {
                id: true,
                slug: true,
                name: true,
                saleUnit: true,
                price: true,
                stock: true,
                status: true,
                isActive: true,
                partner: { select: { status: true } },
              },
            },
          },
        },
      },
    }),
  ]);
  if (!utilisateur) notFound();
  if (!utilisateur.firstName) return redirect({ href: '/bienvenue', locale });
  const t = await getTranslations('profil');

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-14">
      <header className="mb-8 rounded-card bg-soft p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-primary">{t('espacePersonnel')}</p>
            <h1 className="mt-1 font-display text-3xl font-extrabold">{t('bonjour', { prenom: utilisateur.firstName })}</h1>
            <p className="mt-2 max-w-2xl leading-relaxed text-muted-foreground">{t('introEspace')}</p>
          </div>
          <BoutonDeconnexion />
        </div>
        <nav aria-label={t('raccourcis')} className="mt-5 flex flex-wrap gap-2">
          <Link href="/marche" className="touch-48 inline-flex items-center rounded-pill bg-primary px-4 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">{t('explorerMarche')}</Link>
          <a href="#commandes" className="touch-48 inline-flex items-center rounded-pill border border-border bg-background px-4 font-semibold focus-visible:outline-2 focus-visible:outline-primary">{t('historique')}</a>
          <a href="#adresses" className="touch-48 inline-flex items-center rounded-pill border border-border bg-background px-4 font-semibold focus-visible:outline-2 focus-visible:outline-primary">{t('adressesRaccourci')}</a>
          <a href="#informations" className="touch-48 inline-flex items-center rounded-pill border border-border bg-background px-4 font-semibold focus-visible:outline-2 focus-visible:outline-primary">{t('profilRaccourci')}</a>
        </nav>
      </header>
      <div className="grid gap-6">
        <section id="informations" aria-label={t('profilRaccourci')}>
        <ProfilClient
          prenom={utilisateur.firstName ?? ''}
          genre={utilisateur.gender}
          locale={locale === 'en' ? 'en' : 'fr'}
          langueInitiale={utilisateur.locale}
          regionId={utilisateur.preferredRegionId ?? regions[0]?.id ?? ''}
          regions={regions}
          telephone={utilisateur.phone}
          email={utilisateur.email}
        />
        </section>
        <section id="commandes" className="rounded-card border border-border bg-background p-5 sm:p-7">
          <h2 className="font-display text-xl font-bold">{t('historique')}</h2>
          {commandes.length ? (
            <ul className="mt-4 divide-y divide-border">
              {commandes.map((commande) => {
                const produits = commande.items.flatMap(({ product, quantity }) =>
                  estProduitPublic(product) && product.stock > 0
                    ? [
                        {
                          produitId: product.id,
                          slug: product.slug,
                          nom: product.name,
                          unite: product.saleUnit,
                          prixUnitaire: product.price,
                          quantite: Math.min(quantity, product.stock, 99),
                        },
                      ]
                    : [],
                );
                return (
                  <li key={commande.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{commande.number}</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {new Intl.DateTimeFormat(locale === 'fr' ? 'fr-SN' : 'en-SN', {
                            dateStyle: 'medium',
                            timeZone: 'Africa/Dakar',
                          }).format(commande.createdAt)}
                          {' · '}
                          {t('articles', { nombre: commande.items.length })}
                        </p>
                        <p className="mt-1 text-sm">{formatFcfa(commande.total)}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="rounded-pill bg-soft px-3 py-1 text-sm font-semibold">
                          {t(`statuts.${commande.status}`)}
                        </span>
                        <Link
                          href={`/commande/${encodeURIComponent(commande.number)}/suivi`}
                          className="touch-48 inline-flex items-center rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          {t('suivre')}
                        </Link>
                      </div>
                    </div>
                    <RecommanderCommande
                      articles={produits.map(({ quantite, ...article }) => ({ article, quantite }))}
                    />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-muted-foreground">{t('aucuneCommande')}</p>
          )}
        </section>
      </div>
      <section id="adresses" className="mt-6">
      <GestionAdresses
        regions={regions}
        regionInitiale={utilisateur.preferredRegionId ?? regions[0]?.id ?? ''}
        adresses={adresses.map((adresse) => ({
          id: adresse.id,
          label: adresse.label,
          regionId: adresse.regionId,
          regionName: adresse.region.name,
          zoneId: adresse.zoneId,
          zoneName: adresse.zone?.name ?? null,
          district: adresse.district,
          landmark: adresse.landmark,
          lat: adresse.lat,
          lng: adresse.lng,
          isDefault: adresse.isDefault,
          hasOrders: adresse._count.orders > 0,
        }))}
      />
      </section>
    </main>
  );
}
