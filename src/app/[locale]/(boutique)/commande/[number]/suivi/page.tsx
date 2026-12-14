import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { redirect } from '@/i18n/navigation';
import { TimelineCommande } from '@/components/commande/TimelineCommande';
import { formatFcfa } from '@/lib/money';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function PageSuiviCommande({
  params,
}: PageProps<'/[locale]/commande/[number]/suivi'>) {
  const [{ locale, number }, session] = await Promise.all([
    params,
    auth.api.getSession({ headers: await headers() }),
  ]);
  if (!session) return redirect({ href: '/connexion', locale });

  const [commande, t] = await Promise.all([
    prisma.order.findFirst({
      where: { number, customerId: session.user.id },
      select: {
        number: true,
        status: true,
        total: true,
        deliveryCode: true,
        createdAt: true,
        items: { select: { id: true, name: true, quantity: true, unitPrice: true } },
        address: {
          select: {
            label: true,
            district: true,
            landmark: true,
            region: { select: { name: true } },
          },
        },
        statusHistory: { select: { status: true, createdAt: true }, orderBy: { createdAt: 'asc' } },
      },
    }),
    getTranslations('suiviCommande'),
  ]);
  if (!commande) notFound();

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-14">
      <p className="text-sm font-semibold text-primary">
        {t('numero', { number: commande.number })}
      </p>
      <h1 className="mt-1 font-display text-3xl font-extrabold">{t('titre')}</h1>
      <p className="mt-2 text-muted-foreground">{t(`statuts.${commande.status}`)}</p>

      {commande.status === 'EN_LIVRAISON' ? (
        <div className="mt-6 rounded-card border border-primary bg-soft p-5">
          <p className="text-sm font-semibold">{t('codeTitre')}</p>
          <p
            aria-label={t('codeAccessible')}
            className="mt-1 font-display text-4xl font-extrabold tracking-[0.25em]"
          >
            {commande.deliveryCode}
          </p>
        </div>
      ) : null}

      <div className="mt-7 grid gap-6 md:grid-cols-[1fr_18rem]">
        <div className="rounded-card border border-border bg-background p-5">
          <h2 className="font-display text-xl font-bold">{t('timeline')}</h2>
          <TimelineCommande
            locale={locale === 'en' ? 'en' : 'fr'}
            evenements={commande.statusHistory.map((event) => ({
              status: event.status,
              createdAt: event.createdAt.toISOString(),
            }))}
          />
        </div>
        <aside className="h-fit rounded-card border border-border bg-background p-5">
          <h2 className="font-display text-xl font-bold">{t('resume')}</h2>
          <ul className="mt-4 space-y-3">
            {commande.items.map((item) => (
              <li key={item.id} className="flex justify-between gap-3 text-sm">
                <span>
                  {item.quantity} × {item.name}
                </span>
                <span className="shrink-0 font-semibold">
                  {formatFcfa(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex justify-between border-t border-border pt-3">
            <span className="font-semibold">{t('total')}</span>
            <strong>{formatFcfa(commande.total)}</strong>
          </p>
          <div className="mt-5 border-t border-border pt-4 text-sm">
            <p className="font-semibold">{t('livraison')}</p>
            <p className="mt-1">
              {commande.address.label} · {commande.address.district}, {commande.address.region.name}
            </p>
            {commande.address.landmark ? (
              <p className="mt-1 text-muted-foreground">{commande.address.landmark}</p>
            ) : null}
          </div>
        </aside>
      </div>
    </section>
  );
}
