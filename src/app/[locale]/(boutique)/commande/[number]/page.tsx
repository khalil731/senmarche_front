import {ReceiptText as PageIcon} from 'lucide-react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { Link, redirect } from '@/i18n/navigation';
import { verifierEtAppliquerSessionWave } from '@/features/paiement/wave';
import { verifierEtAppliquerFacturePayDunya } from '@/features/paiement/confirmation-paydunya';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function PageRetourCommande({
  params,
}: PageProps<'/[locale]/commande/[number]'>) {
  const [{ locale, number }, session] = await Promise.all([
    params,
    auth.api.getSession({ headers: await headers() }),
  ]);
  if (!session) return redirect({ href: '/connexion', locale });

  const commande = await prisma.order.findFirst({
    where: { number, customerId: session.user.id },
    select: {
      id: true,
      number: true,
      status: true,
      payments: {
        where: { provider: { in: ['WAVE', 'AGREGATEUR'] } },
        select: { provider: true, providerRef: true },
        take: 1,
      },
    },
  });
  if (!commande) notFound();

  const paiement = commande.payments[0];
  if (commande.status === 'EN_ATTENTE_PAIEMENT' && paiement?.providerRef) {
    if (paiement.provider === 'WAVE') {
      await verifierEtAppliquerSessionWave(paiement.providerRef);
    } else if (paiement.provider === 'AGREGATEUR') {
      await verifierEtAppliquerFacturePayDunya(paiement.providerRef, commande.id);
    }
  }
  const etatFinal = await prisma.order.findUniqueOrThrow({
    where: { id: commande.id },
    select: { status: true },
  });
  const t = await getTranslations('commande');
  const cleEtat =
    etatFinal.status === 'PAYEE' ? 'payee' : etatFinal.status === 'ANNULEE' ? 'annulee' : 'attente';

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-12 sm:py-20">
      <p className="text-sm font-semibold text-primary">
        {t('numero', { number: commande.number })}
      </p>
      <h1 className="mt-2 font-display text-3xl font-extrabold"><PageIcon className="pageIcon" aria-hidden/>{t(`${cleEtat}.titre`)}</h1>
      <p className="mt-3 text-muted-foreground">{t(`${cleEtat}.texte`)}</p>
      {etatFinal.status === 'EN_ATTENTE_PAIEMENT' ? (
        <p className="mt-4 rounded-card bg-soft p-4 text-sm">{t('attente.conseil')}</p>
      ) : null}
      <Link
        href={
          etatFinal.status === 'EN_ATTENTE_PAIEMENT'
            ? '/panier'
            : `/commande/${encodeURIComponent(commande.number)}/suivi`
        }
        className="touch-48 mt-7 inline-flex items-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {etatFinal.status === 'EN_ATTENTE_PAIEMENT' ? t('retourPanier') : t('suivre')}
      </Link>
    </section>
  );
}
