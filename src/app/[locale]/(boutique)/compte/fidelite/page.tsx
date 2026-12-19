import { BadgePercent as PageIcon } from 'lucide-react';
import { regles } from '@/features/admin/regles';
import { Parrainage } from '@/components/account/Parrainage';
import { eligible } from '@/features/fidelite/parrainage';
import { headers } from 'next/headers';

import { getTranslations } from 'next-intl/server';

import { redirect } from '@/i18n/navigation';
import { niveauPour, prochainNiveau, reductionPourPoints } from '@/features/fidelite/bareme';
import { auth } from '@/lib/auth';
import { formatFcfa } from '@/lib/money';
import { prisma } from '@/lib/prisma';

export const instant = false;

export default async function PageFidelite({ params }: PageProps<'/[locale]/compte/fidelite'>) {
  const [{ locale }, session] = await Promise.all([
    params,
    auth.api.getSession({ headers: await headers() }),
  ]);
  if (!session) return redirect({ href: '/connexion', locale });

  const fidelite = await regles(prisma);
  const [compte, t, profil, peutSaisir] = await Promise.all([
    prisma.loyaltyAccount.findUnique({
      where: { userId: session.user.id },
      select: {
        balance: true,
        points12m: true,
        tier: true,
        transactions: {
          select: { id: true, points: true, reason: true, createdAt: true, orderId: true },
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
      },
    }),
    getTranslations('fidelite'),
    prisma.user.findUnique({
      where: { id: session.user.id, isBlocked: false },
      select: { referralCode: true, referredById: true },
    }),
    prisma.user.findFirst({ where: { id: session.user.id, ...eligible }, select: { id: true } }),
  ]);

  const solde = compte?.balance ?? 0;
  const points12m = compte?.points12m ?? 0;
  const niveau = compte?.tier ?? niveauPour(points12m);
  const suivant = prochainNiveau(points12m);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-3xl font-extrabold">
          <PageIcon className="pageIcon" aria-hidden />
          {t('titre')}
        </h1>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <p className="rounded-card border border-border bg-background p-4">
          <span className="block text-sm text-muted-foreground">{t('solde')}</span>
          <strong className="mt-1 block font-display text-2xl font-extrabold tabular-nums">
            {solde}
          </strong>
          {reductionPourPoints(solde) > 0 ? (
            <span className="mt-1 block text-xs text-muted-foreground">
              {t('equivaut', { montant: formatFcfa(reductionPourPoints(solde)) })}
            </span>
          ) : null}
        </p>
        <p className="rounded-card border border-border bg-background p-4">
          <span className="block text-sm text-muted-foreground">{t('niveau')}</span>
          <strong className="mt-1 block font-display text-2xl font-extrabold">
            {t(`niveaux.${niveau}`)}
          </strong>
        </p>
        <p className="rounded-card border border-border bg-background p-4">
          <span className="block text-sm text-muted-foreground">{t('douzeMois')}</span>
          <strong className="mt-1 block font-display text-2xl font-extrabold tabular-nums">
            {points12m}
          </strong>
          {suivant ? (
            <span className="mt-1 block text-xs text-muted-foreground">
              {t('prochain', { niveau: t(`niveaux.${suivant.niveau}`), points: suivant.manquants })}
            </span>
          ) : null}
        </p>
      </div>

      <section className="mt-6 rounded-card bg-soft p-5">
        <h2 className="font-display text-xl font-bold">{t('gagner')}</h2>
        <p className="mt-2">
          {t('bareme', {
            achat: fidelite.fcfaParPoint,
            points: fidelite.conversion.points,
            montant: fidelite.conversion.reductionFcfa,
            avis: fidelite.bonusAvis,
          })}
        </p>
        {profil && (
          <>
            <p className="mt-3">{t('partager', { bonus: fidelite.bonusParrainage })}</p>
            <code className="mt-2 block rounded-xl bg-background p-3 break-all select-all">
              {profil.referralCode}
            </code>
            {profil.referredById ? (
              <p role="status" className="mt-3">
                {t('enregistre')}
              </p>
            ) : peutSaisir ? (
              <Parrainage />
            ) : null}
          </>
        )}
      </section>

      <h2 className="mt-8 font-display text-xl font-bold">{t('historique')}</h2>
      {!compte || compte.transactions.length === 0 ? (
        <p className="mt-3 rounded-card bg-soft p-5 text-muted-foreground">{t('aucun')}</p>
      ) : (
        <ul className="mt-3 divide-y divide-border rounded-card border border-border bg-background">
          {compte.transactions.map((ligne) => (
            <li key={ligne.id} className="flex items-center justify-between gap-3 p-4 text-sm">
              <span>
                <span className="block font-semibold">{t(`raisons.${ligne.reason}`)}</span>
                <span className="block text-xs text-muted-foreground">
                  {ligne.createdAt.toISOString().slice(0, 10)}
                </span>
              </span>
              <strong className="tabular-nums">
                {ligne.points > 0 ? `+${ligne.points}` : ligne.points}
              </strong>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
