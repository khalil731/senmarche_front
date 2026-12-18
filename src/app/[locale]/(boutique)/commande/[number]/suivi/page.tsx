import {ReceiptText as PageIcon} from 'lucide-react';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { redirect } from '@/i18n/navigation';
import { AnnulationCommande } from '@/components/commande/AnnulationCommande';
import { FormulaireReclamation } from '@/components/commande/FormulaireReclamation';
import { PropositionRemplacement } from '@/components/commande/PropositionRemplacement';
import { TimelineCommande } from '@/components/commande/TimelineCommande';
import { fenetreAnnulation } from '@/features/commandes/annulation';
import { fenetreReclamation } from '@/features/commandes/reclamation';
import { fenetreReponse } from '@/features/commandes/remplacement';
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
        id: true,
        items: {
          select: {
            id: true,
            name: true,
            quantity: true,
            unitPrice: true,
            removedAt: true,
            // Propositions de remplacement en attente (3.20) : une par ligne.
            replacements: {
              where: { status: 'PROPOSE' },
              select: { id: true, name: true, unitPrice: true, reason: true, createdAt: true },
              take: 1,
            },
          },
        },
        claims: { select: { id: true, status: true, photos: true }, take: 1 },
        address: {
          select: {
            label: true,
            district: true,
            landmark: true,
            region: { select: { name: true } },
          },
        },
        statusHistory: { select: { status: true, createdAt: true }, orderBy: { createdAt: 'asc' } },
        // Heure du paiement vérifié : départ des dix minutes d'annulation (3.19).
        payments: {
          where: { status: 'SUCCES' },
          select: { verifiedAt: true },
          orderBy: { verifiedAt: 'desc' },
          take: 1,
        },
      },
    }),
    getTranslations('suiviCommande'),
  ]);
  const tReclamation = await getTranslations('reclamation');
  if (!commande) notFound();

  // Fenêtre calculée côté serveur : le client ne reçoit qu'un nombre de
  // secondes, jamais le droit de décider lui-même si le délai court encore.
  const annulation =
    commande.status === 'PAYEE'
      ? fenetreAnnulation(commande.payments[0]?.verifiedAt ?? null)
      : null;

  // Réclamation : trente minutes après la livraison (3.21), comptées depuis
  // l'horodatage de l'événement LIVREE et non depuis l'horloge du visiteur.
  const livreeLe =
    [...commande.statusHistory].reverse().find((event) => event.status === 'LIVREE')?.createdAt ??
    null;
  const reclamation = fenetreReclamation(livreeLe);
  const propositions = commande.items.flatMap((item) =>
    item.replacements.map((proposition) => ({
      ...proposition,
      ligne: item.name,
      quantite: item.quantity,
      prixOrigine: item.unitPrice,
      secondesRestantes: fenetreReponse(proposition.createdAt).secondesRestantes,
    })),
  );

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-14">
      <p className="text-sm font-semibold text-primary">
        {t('numero', { number: commande.number })}
      </p>
      <h1 className="mt-1 font-display text-3xl font-extrabold"><PageIcon className="pageIcon" aria-hidden/>{t('titre')}</h1>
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

      {annulation?.ouverte ? (
        <AnnulationCommande
          numero={commande.number}
          secondesRestantes={annulation.secondesRestantes}
        />
      ) : null}

      {propositions.map((proposition) => (
        <PropositionRemplacement
          key={proposition.id}
          replacementId={proposition.id}
          ligne={proposition.ligne}
          quantite={proposition.quantite}
          prixOrigine={proposition.prixOrigine}
          nomPropose={proposition.name}
          prixPropose={proposition.unitPrice}
          motif={proposition.reason}
          secondesRestantes={proposition.secondesRestantes}
        />
      ))}

      {commande.status === 'LIVREE' && reclamation.ouverte && commande.claims.length === 0 ? (
        <FormulaireReclamation
          orderId={commande.id}
          secondesRestantes={reclamation.secondesRestantes}
        />
      ) : null}

      {commande.claims.length > 0 ? (
        <div className="mt-6 rounded-card border border-border bg-soft p-4">
          <p className="text-sm">{t('reclamationDeposee')}</p>
          {/* Lui remontrer ses propres photos : c'est la seule preuve qu'il a
              que l'envoi est bien parti, et elles ne sont servies qu'à lui. */}
          {commande.claims[0].photos.length > 0 ? (
            <>
              <p className="mt-3 text-xs font-semibold">{tReclamation('photos')}</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {commande.claims[0].photos.map((photo, rang) => (
                  <li key={photo}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo}
                      alt={tReclamation('apercuEnvoye', { rang: rang + 1 })}
                      loading="lazy"
                      className="size-20 rounded-card border border-border object-cover"
                    />
                  </li>
                ))}
              </ul>
            </>
          ) : null}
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
              <li
                key={item.id}
                className={`flex justify-between gap-3 text-sm ${
                  item.removedAt ? 'text-muted-foreground line-through' : ''
                }`}
              >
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
