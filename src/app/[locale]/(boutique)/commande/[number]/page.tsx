import { ArrowRight, Bike, CircleCheck, Clock3, KeyRound, PackageCheck, ShoppingBasket, Undo2, XCircle } from 'lucide-react';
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

  const payee = etatFinal.status === 'PAYEE';
  const attente = etatFinal.status === 'EN_ATTENTE_PAIEMENT';
  const Icone = payee ? CircleCheck : attente ? Clock3 : XCircle;
  // Ce qui se passe ensuite : uniquement des règles actées (doc 10),
  // aucun délai de livraison inventé.
  const etapes = [
    { icone: PackageCheck, texte: t('suite.preparation') },
    { icone: Bike, texte: t('suite.livraison') },
    { icone: KeyRound, texte: t('suite.code') },
    { icone: Undo2, texte: t('suite.annulation') },
  ];

  return (
    <section className="mx-auto w-full max-w-2xl px-4 py-8 sm:py-16">
      <div
        className="confirmation-commande relative overflow-hidden rounded-[28px] border border-border bg-card p-6 text-center shadow-theme sm:p-10"
        data-etat={cleEtat}
      >
        {payee ? (
          <div className="confettis" aria-hidden>
            {Array.from({ length: 14 }, (_, rang) => (
              <span key={rang} style={{ '--rang': rang } as React.CSSProperties} />
            ))}
          </div>
        ) : null}
        <span className="confirmation-pastille mx-auto grid size-20 place-items-center rounded-full">
          <Icone className="size-10" aria-hidden strokeWidth={2.2} />
        </span>
        <p className="mt-5 inline-flex rounded-pill bg-soft px-3 py-1 text-sm font-semibold text-primary">
          {t('numero', { number: commande.number })}
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-balance sm:text-4xl">
          {t(`${cleEtat}.titre`)}
        </h1>
        <p className="mx-auto mt-3 max-w-md text-muted-foreground text-pretty">{t(`${cleEtat}.texte`)}</p>
        {attente ? (
          <p className="mt-5 rounded-card bg-soft p-4 text-sm">{t('attente.conseil')}</p>
        ) : null}

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href={attente ? '/panier' : `/commande/${encodeURIComponent(commande.number)}/suivi`}
            className="touch-48 inline-flex items-center justify-center gap-2 rounded-pill bg-primary px-6 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {attente ? t('retourPanier') : t('suivre')}
            <ArrowRight className="size-5" aria-hidden />
          </Link>
          <Link
            href="/marche"
            className="touch-48 inline-flex items-center justify-center gap-2 rounded-pill border border-border bg-background px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <ShoppingBasket className="size-5" aria-hidden />
            {t('continuer')}
          </Link>
        </div>
      </div>

      {payee ? (
        <div className="mt-6 rounded-[24px] border border-border bg-card p-5 sm:p-7">
          <h2 className="font-display text-lg font-bold">{t('suite.titre')}</h2>
          <ol className="mt-4 grid gap-3">
            {etapes.map(({ icone: IconeEtape, texte }, rang) => (
              <li key={rang} className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-soft text-primary">
                  <IconeEtape className="size-5" aria-hidden />
                </span>
                <span className="pt-1.5 text-sm">{texte}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </section>
  );
}
