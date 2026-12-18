import { BellRing, CalendarDays } from 'lucide-react';
import { espace } from '@/features/auth/espace';
import { prisma } from '@/lib/prisma';
import { redirect, Link } from '@/i18n/navigation';
import { libelles } from '@/features/admin/permissions';
export const instant = false;
export default async function Evenements({ params }: PageProps<'/[locale]/evenements'>) {
  const { locale } = await params;
  const user = await espace();
  if (!user) return redirect({ locale, href: '/connexion' });
  const maintenant = new Date();
  const [ventes, commandes, produits, plats] = await Promise.all([
    prisma.flashSale.findMany({
      where: { startsAt: { lte: maintenant }, endsAt: { gt: maintenant } },
      select: { title: true, endsAt: true },
      take: 10,
    }),
    prisma.orderStatusEvent.findMany({
      where: { order: { customerId: user.id } },
      select: { status: true, createdAt: true, order: { select: { number: true } } },
      orderBy: { createdAt: 'desc' },
      take: 15,
    }),
    prisma.product.findMany({
      where: { status: 'PUBLIE', isActive: true, partnerId: null },
      select: { name: true, slug: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.auditLog.findMany({
      where: { action: 'PLAT_CREE', entity: 'Dish' },
      select: { entityId: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 10,
    }),
  ]);
  const recettes = await prisma.dish.findMany({
    where: { isActive: true, id: { in: plats.map((p) => p.entityId ?? '') } },
    select: { id: true, name: true, slug: true },
  });
  const entrees = [
    ...ventes.map((v) => ({
      titre: v.title,
      detail: 'Vente flash jusqu’au',
      date: v.endsAt,
      lien: '/',
    })),
    ...commandes.map((c) => ({
      titre: c.order.number,
      detail: c.status.replaceAll('_', ' ').toLowerCase(),
      date: c.createdAt,
      lien: '/commande/' + c.order.number,
    })),
    ...produits.map((p) => ({
      titre: p.name,
      detail: 'Nouveau produit',
      date: p.createdAt,
      lien: '/produit/' + p.slug,
    })),
    ...recettes.map((p) => ({
      titre: p.name,
      detail: 'Recette',
      date: plats.find((a) => a.entityId === p.id)!.createdAt,
      lien: '/je-cuisine/' + p.slug,
    })),
  ].sort((a, b) => +b.date - +a.date);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold">
        <BellRing className="pageIcon" />
        Mes événements
      </h1>
      {user.annonce?.texte && <p className="my-5 rounded-card bg-soft p-5">{user.annonce.texte}</p>}
      {user.profil && (
        <Link
          href={user.lien}
          className="my-4 block rounded-card bg-primary p-5 text-primary-foreground"
        >
          <strong>{user.profil.nom}</strong>
          <p>{user.profil.actions.map((a) => libelles[a]).join(' · ')}</p>
        </Link>
      )}
      <ul className="mt-6 divide-y divide-border">
        {entrees.map((e) => (
          <li key={e.lien + e.titre + e.date.toISOString()}>
            <Link href={e.lien} className="flex items-center gap-4 rounded-card p-4 hover:bg-soft">
              <CalendarDays className="shrink-0 text-primary" />
              <div>
                <strong>{e.titre}</strong>
                <p className="text-sm text-muted-foreground">
                  {e.detail} · {e.date.toLocaleDateString('fr-FR')}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
