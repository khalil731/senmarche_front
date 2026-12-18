import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { Link, redirect } from '@/i18n/navigation';
import { GestionAdresses } from '@/components/account/GestionAdresses';
import { ProfilClient } from '@/components/account/ProfilClient';
import { RecommanderCommande } from '@/components/account/RecommanderCommande';
import {
  ArrowRight,
  ChefHat,
  ContactRound,
  History,
  MapPin,
  Package,
  ShoppingBag,
  ShoppingBasket,
  Sparkles,
  UserRound as PageIcon,
} from 'lucide-react';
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

  const [utilisateur, regions, adresses, commandes, fidelite, nombreCommandes] = await Promise.all([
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
    prisma.loyaltyAccount.findUnique({
      where: { userId: session.user.id },
      select: { balance: true },
    }),
    prisma.order.count({ where: { customerId: session.user.id } }),
  ]);
  if (!utilisateur) notFound();
  if (!utilisateur.firstName) return redirect({ href: '/bienvenue', locale });
  const t = await getTranslations('profil');
  const dateCommande = new Intl.DateTimeFormat(locale === 'fr' ? 'fr-SN' : 'en-SN', {
    dateStyle: 'medium',
    timeZone: 'Africa/Dakar',
  });
  const nombre = new Intl.NumberFormat(locale === 'fr' ? 'fr-SN' : 'en-SN');
  const raccourci =
    'touch-48 inline-flex items-center justify-center gap-2 rounded-pill px-3 text-sm font-semibold sm:px-4 sm:text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-14">
      <header className="compteIntro mb-8 rounded-card p-5 sm:p-7">
        <p className="text-sm font-semibold">{t('espacePersonnel')}</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold">
          <PageIcon className="pageIcon" aria-hidden />
          {t('bonjour', { prenom: utilisateur.firstName })}
        </h1>
        <p className="mt-2 leading-relaxed">{t('introEspace')}</p>

        <dl className="compteChiffres mt-6 grid grid-cols-3 gap-2 sm:gap-3">
          <div>
            <dt>
              <Package size={16} aria-hidden />
              {t('chiffreCommandes')}
            </dt>
            <dd>{nombre.format(nombreCommandes)}</dd>
          </div>
          <div>
            <dt>
              <MapPin size={16} aria-hidden />
              {t('chiffreAdresses')}
            </dt>
            <dd>{nombre.format(adresses.length)}</dd>
          </div>
          <div>
            <dt>
              <Sparkles size={16} aria-hidden />
              {t('chiffrePoints')}
            </dt>
            <dd>
              {nombre.format(fidelite?.balance ?? 0)}
              <Link href="/compte/fidelite">
                <span className="max-sm:sr-only">{t('voirFidelite')}</span>
                <ArrowRight size={14} aria-hidden />
              </Link>
            </dd>
          </div>
        </dl>

        <nav aria-label={t('raccourcis')} className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <Link href="/marche" className={raccourci}>
            <ShoppingBag size={18} aria-hidden />
            {t('explorerMarche')}
          </Link>
          <a href="#commandes" className={raccourci}>
            <History size={18} aria-hidden />
            {t('historique')}
          </a>
          <a href="#adresses" className={raccourci}>
            <MapPin size={18} aria-hidden />
            {t('adressesRaccourci')}
          </a>
          <a href="#informations" className={raccourci}>
            <ContactRound size={18} aria-hidden />
            {t('profilRaccourci')}
          </a>
        </nav>
      </header>

      <div className="grid gap-10">
        <section id="commandes" aria-labelledby="titre-commandes" className="scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="titre-commandes" className="titreSection">
                <History aria-hidden />
                {t('historique')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">{t('historiqueIntro')}</p>
            </div>
          </div>
          {commandes.length ? (
            <ul className="mt-4 grid gap-3">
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
                  <li key={commande.id} className="carteCompte p-4 sm:p-5">
                    <div className="flex flex-wrap items-start gap-3">
                      <span className="pastilleIcone" aria-hidden>
                        <Package size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-lg font-bold">{commande.number}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {dateCommande.format(commande.createdAt)}
                          {' · '}
                          {t('articles', { nombre: commande.items.length })}
                        </p>
                      </div>
                      <span className="statutCommande" data-ton={tonStatut(commande.status)}>
                        {t(`statuts.${commande.status}`)}
                      </span>
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                      <p className="flex items-baseline gap-2">
                        <span className="text-sm text-muted-foreground">{t('total')}</span>
                        <span className="font-display text-xl font-extrabold">
                          {formatFcfa(commande.total)}
                        </span>
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <RecommanderCommande
                          articles={produits.map(({ quantite, ...article }) => ({
                            article,
                            quantite,
                          }))}
                        />
                        <Link
                          href={`/commande/${encodeURIComponent(commande.number)}/suivi`}
                          className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                        >
                          {t('suivre')}
                          <ArrowRight size={16} aria-hidden />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="etatVide mt-4">
              <span className="pastilleIcone pastilleIcone--grande" aria-hidden>
                <ShoppingBasket size={30} />
              </span>
              <p className="font-display text-lg font-bold">{t('aucuneCommande')}</p>
              <p className="max-w-md text-sm text-muted-foreground">{t('aucuneCommandeIntro')}</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <Link
                  href="/marche"
                  className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ShoppingBag size={18} aria-hidden />
                  {t('explorerMarche')}
                </Link>
                <Link
                  href="/je-cuisine"
                  className="touch-48 inline-flex items-center gap-2 rounded-pill border border-border bg-background px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <ChefHat size={18} aria-hidden />
                  {t('jeCuisine')}
                </Link>
              </div>
            </div>
          )}
        </section>

        <section id="adresses" className="scroll-mt-28">
          <GestionAdresses
            regions={regions}
            regionInitiale={
              regions.find(
                (region) => region.id === utilisateur.preferredRegionId && region.availability === 'AVAILABLE',
              )?.id ??
              regions.find((region) => region.availability === 'AVAILABLE')?.id ??
              regions[0]?.id ??
              ''
            }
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

        <section id="informations" aria-label={t('profilRaccourci')} className="scroll-mt-28">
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
      </div>
    </main>
  );
}

/** Couleur du badge de statut : la teinte ne porte qu'une pastille, le texte reste en couleur de texte (AA). */
function tonStatut(statut: string) {
  switch (statut) {
    case 'LIVREE':
      return 'ok';
    case 'PAYEE':
    case 'EN_PREPARATION':
    case 'EN_LIVRAISON':
      return 'route';
    case 'EN_ATTENTE_PAIEMENT':
      return 'attente';
    default:
      return 'fin';
  }
}
