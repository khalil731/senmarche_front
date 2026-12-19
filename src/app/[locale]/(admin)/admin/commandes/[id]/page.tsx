import { Info } from '@/components/admin/Info';
import { ClipboardList as PageIcon } from 'lucide-react';
import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { ActionsCommande } from '@/components/admin/ActionsCommande';
import { chargerCommandeAdmin, listerLivreurs } from '@/features/admin/commandes';
import { rolesSection } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';
import { TRANSITIONS_COMMANDE } from '@/features/commandes/transitions';
import { PropositionRemplacementAdmin } from '@/components/admin/PropositionRemplacementAdmin';
import { ecartPreparation, STATUTS_PROPOSABLES } from '@/features/commandes/remplacement';
import { formatFcfa } from '@/lib/money';

export const instant = false;

/** Statuts où proposer un remplacement a encore un sens (3.20). */
const PROPOSABLE: readonly string[] = STATUTS_PROPOSABLES;

/** Statuts que l'équipe déclenche à la main ; `REMBOURSEE` passe par le remboursement. */
const STATUTS_MANUELS = ['EN_PREPARATION', 'EN_LIVRAISON', 'LIVREE', 'ANNULEE'] as const;

export default async function PageCommandeAdmin({
  params,
}: PageProps<'/[locale]/admin/commandes/[id]'>) {
  const { locale, id } = await params;
  const acteur = await requireRole(rolesSection('commandes'), locale, 'commandes');

  const [commande, livreurs, t, tStatuts] = await Promise.all([
    chargerCommandeAdmin(id),
    listerLivreurs(),
    getTranslations('admin'),
    getTranslations('suiviCommande.statuts'),
  ]);
  if (!commande) notFound();

  const ecart = ecartPreparation(commande.subtotal, commande.items);
  const suivants = (TRANSITIONS_COMMANDE[commande.status] ?? []).filter((statut) =>
    (STATUTS_MANUELS as readonly string[]).includes(statut),
  );
  const remboursable = commande.refunds.every((r) => r.status !== 'REUSSI');

  return (
    <div className="max-w-4xl">
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {commande.number}
        </h1>
      </header>
      <Info texte="Ouvrez la commande pour suivre son traitement, vérifier son paiement et affecter un livreur." />
      <p className="mt-1 text-sm text-muted-foreground">
        {tStatuts(commande.status)} ·{' '}
        {commande.createdAt.toISOString().slice(0, 16).replace('T', ' ')}
        {commande.slot ? ` · ${commande.slot}` : ''}
      </p>

      {ecart > 0 && commande.status !== 'REMBOURSEE' && (
        <p role="status" className="my-4 rounded-card border p-4 font-semibold">
          {t('commande.ecart', { montant: formatFcfa(ecart) })}
        </p>
      )}
      <ActionsCommande
        permissions={acteur.permissions}
        orderId={commande.id}
        statuts={[...suivants]}
        libellesStatuts={Object.fromEntries(suivants.map((s) => [s, tStatuts(s)]))}
        livreurs={livreurs.map((livreur) => ({
          id: livreur.id,
          nom: livreur.firstName ?? livreur.phone ?? livreur.id,
        }))}
        livreurActuel={commande.courier?.id ?? ''}
        remboursable={remboursable}
      />

      <div className="mt-7 grid gap-4 md:grid-cols-2">
        <section className="rounded-card border border-border bg-background p-5">
          <h2 className="font-display text-lg font-bold">{t('commande.client')}</h2>
          <p className="mt-2 text-sm">
            {commande.customer.firstName ?? '—'} {commande.customer.lastName ?? ''}
          </p>
          <p className="text-sm text-muted-foreground">{commande.customer.phone ?? '—'}</p>
          {commande.customer.isBlocked ? (
            <p className="mt-2 text-sm font-semibold">{t('commande.clientBloque')}</p>
          ) : null}
        </section>

        <section className="rounded-card border border-border bg-background p-5">
          <h2 className="font-display text-lg font-bold">{t('commande.livraison')}</h2>
          <p className="mt-2 text-sm">
            {commande.address.label} · {commande.address.district}, {commande.address.region.name}
          </p>
          {commande.address.landmark ? (
            <p className="text-sm text-muted-foreground">{commande.address.landmark}</p>
          ) : null}
          <p className="mt-2 text-sm">
            {t('commande.code')}{' '}
            <strong className="tracking-[0.2em]">{commande.deliveryCode}</strong>
          </p>
        </section>
      </div>

      <section className="mt-4 rounded-card border border-border bg-background p-5">
        <h2 className="font-display text-lg font-bold">{t('commande.articles')}</h2>
        <ul className="mt-3 divide-y divide-border">
          {commande.items.map((item) => (
            <li key={item.id} className="py-2 text-sm">
              <div
                className={`flex justify-between gap-3 ${
                  item.removedAt ? 'text-muted-foreground line-through' : ''
                }`}
              >
                <span>
                  {item.quantity} × {item.name}
                  {item.shade ? ` · ${item.shade.shadeName}` : ''}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatFcfa(item.unitPrice * item.quantity)}
                </span>
              </div>
              {item.replacements.length ? (
                <p className="mt-1 text-xs text-muted-foreground">
                  {t('commande.remplacementEnAttente', {
                    produit: item.replacements[0].name,
                    prix: formatFcfa(item.replacements[0].unitPrice),
                  })}
                </p>
              ) : null}
              {!item.removedAt && !item.replacements.length && PROPOSABLE.includes(commande.status)
                ? (!acteur.permissions || acteur.permissions.includes('remplacement')) && (
                    <PropositionRemplacementAdmin
                      orderItemId={item.id}
                      prixOrigine={item.unitPrice}
                      provider={
                        commande.payments.find((p) => p.status === 'SUCCES')?.provider ?? null
                      }
                    />
                  )
                : null}
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-border pt-3 text-sm">
          <div className="flex justify-between">
            <dt>{t('commande.sousTotal')}</dt>
            <dd className="tabular-nums">{formatFcfa(commande.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>{t('commande.fraisLivraison')}</dt>
            <dd className="tabular-nums">{formatFcfa(commande.deliveryFee)}</dd>
          </div>
          {commande.discount > 0 ? (
            <div className="flex justify-between">
              <dt>{t('commande.remise')}</dt>
              <dd className="tabular-nums">−{formatFcfa(commande.discount)}</dd>
            </div>
          ) : null}
          {commande.pointsUsed > 0 ? (
            <div className="flex justify-between">
              <dt>{t('commande.points')}</dt>
              <dd className="tabular-nums">{commande.pointsUsed}</dd>
            </div>
          ) : null}
          <div className="flex justify-between border-t border-border pt-2 font-semibold">
            <dt>{t('commande.total')}</dt>
            <dd className="tabular-nums">{formatFcfa(commande.total)}</dd>
          </div>
        </dl>
      </section>

      <section className="mt-4 rounded-card border border-border bg-background p-5">
        <h2 className="font-display text-lg font-bold">{t('commande.paiements')}</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {commande.payments.map((paiement) => (
            <li key={paiement.id} className="flex flex-wrap justify-between gap-2">
              <span>
                {paiement.provider} · {paiement.status}
                {paiement.providerRef ? ` · ${paiement.providerRef}` : ''}
              </span>
              <span className="tabular-nums">{formatFcfa(paiement.amount)}</span>
            </li>
          ))}
          {commande.payments.length === 0 ? <li>{t('commande.aucunPaiement')}</li> : null}
        </ul>

        {commande.refunds.length > 0 ? (
          <>
            <h3 className="mt-5 font-semibold">{t('commande.remboursements')}</h3>
            <ul className="mt-2 space-y-2 text-sm">
              {commande.refunds.map((remboursement) => (
                <li key={remboursement.id}>
                  <span className="font-semibold">
                    {t(`remboursement.statuts.${remboursement.status}`)}
                  </span>{' '}
                  · {formatFcfa(remboursement.amount)} · {remboursement.reason}
                  {remboursement.lastError ? (
                    <span className="block text-muted-foreground">{remboursement.lastError}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      <section className="mt-4 rounded-card border border-border bg-background p-5">
        <h2 className="font-display text-lg font-bold">{t('commande.historique')}</h2>
        <ol className="mt-3 space-y-2 text-sm">
          {commande.statusHistory.map((evenement) => (
            <li key={evenement.id}>
              <span className="font-semibold">{tStatuts(evenement.status)}</span>{' '}
              <span className="text-muted-foreground">
                {evenement.createdAt.toISOString().slice(0, 16).replace('T', ' ')}
              </span>
              {evenement.note ? (
                <span className="block text-muted-foreground">{evenement.note}</span>
              ) : null}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
