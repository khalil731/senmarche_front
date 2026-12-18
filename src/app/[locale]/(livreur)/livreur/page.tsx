import {Truck as PageIcon} from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { ConfirmationLivraison } from '@/components/livreur/ConfirmationLivraison';
import { ROLES_ESPACE_LIVREUR } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';
import { chargerTournee } from '@/features/livreur/tournee';

export const instant = false;

export default async function PageTournee({ params }: PageProps<'/[locale]/livreur'>) {
  const { locale } = await params;
  const acteur = await requireRole(ROLES_ESPACE_LIVREUR, locale);

  const [t, tStatuts, tournee] = await Promise.all([
    getTranslations('livreur'),
    getTranslations('suiviCommande.statuts'),
    chargerTournee(acteur.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-2xl">
      <h1 className="font-display text-2xl font-extrabold"><PageIcon className="pageIcon" aria-hidden/>{t('mesLivraisons')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {t('resume', { restantes: tournee.aLivrer.length, livrees: tournee.livreesDuJour })}
      </p>

      {tournee.aLivrer.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucune')}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {tournee.aLivrer.map((commande) => (
            <li key={commande.id} className="rounded-card border border-border bg-background p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display text-lg font-bold">{commande.number}</p>
                <p className="text-sm font-semibold">{tStatuts(commande.status)}</p>
              </div>

              <p className="mt-2 text-sm">
                {commande.address.label} · {commande.address.district},{' '}
                {commande.address.region.name}
              </p>
              {commande.address.landmark ? (
                <p className="text-sm text-muted-foreground">{commande.address.landmark}</p>
              ) : null}
              {commande.slot ? (
                <p className="text-sm text-muted-foreground">{t(`creneaux.${commande.slot}`)}</p>
              ) : null}

              <ul className="mt-3 text-sm text-muted-foreground">
                {commande.items.map((ligne) => (
                  <li key={ligne.id}>
                    {ligne.quantity} × {ligne.name}
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-2">
                {commande.customer.phone ? (
                  <a
                    href={`tel:${commande.customer.phone}`}
                    className="touch-48 inline-flex items-center rounded-pill border border-border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {t('appeler', { nom: commande.customer.firstName ?? '' })}
                  </a>
                ) : null}
                {commande.address.lat !== null && commande.address.lng !== null ? (
                  <a
                    href={`geo:${commande.address.lat},${commande.address.lng}`}
                    className="touch-48 inline-flex items-center rounded-pill border border-border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {t('itineraire')}
                  </a>
                ) : null}
              </div>

              {commande.status === 'EN_LIVRAISON' ? (
                <ConfirmationLivraison orderId={commande.id} />
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">{t('pasEncorePartie')}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
