import {
  CheckCircle2,
  Clock,
  KeyRound,
  MapPin,
  Navigation,
  Package,
  PackageCheck,
  Phone,
  Truck,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { ConfirmationLivraison } from '@/components/livreur/ConfirmationLivraison';
import { ROLES_ESPACE_LIVREUR } from '@/features/admin/navigation';
import { requireRole } from '@/features/auth/roles-serveur';
import { chargerTournee } from '@/features/livreur/tournee';

export const instant = false;

const BOUTON =
  'touch-48 inline-flex items-center justify-center gap-2 rounded-pill px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/**
 * Tournée du livreur (tâche 3.10, refonte du 19 déc. 2026).
 *
 * Pensée pour un téléphone tenu d'une main, en pleine rue : un résumé en deux
 * chiffres, puis un arrêt par carte, numéroté, avec l'adresse en gros, deux
 * boutons (appeler, itinéraire) et la saisie du code quand la commande est
 * partie. Les trois gestes du métier sont rappelés une fois, en haut.
 */
export default async function PageTournee({ params }: PageProps<'/[locale]/livreur'>) {
  const { locale } = await params;
  const acteur = await requireRole(ROLES_ESPACE_LIVREUR, locale);

  const [t, tStatuts, tournee] = await Promise.all([
    getTranslations('livreur'),
    getTranslations('suiviCommande.statuts'),
    chargerTournee(acteur.id),
  ]);

  const etapes = [
    { cle: 'etape1', Icone: Phone },
    { cle: 'etape2', Icone: Package },
    { cle: 'etape3', Icone: KeyRound },
  ] as const;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <header className="tournee-resume relative isolate overflow-hidden rounded-card p-5 text-white sm:p-7">
        <p className="flex items-center gap-2 text-sm font-semibold opacity-90">
          <Truck aria-hidden className="size-5" />
          {t('tourneeDuJour')}
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold">{t('mesLivraisons')}</h1>

        <dl className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/12 p-4 ring-1 ring-white/20">
            <dt className="text-sm opacity-90">{t('statALivrer')}</dt>
            <dd className="font-display text-4xl font-extrabold tabular-nums">
              {tournee.aLivrer.length}
            </dd>
          </div>
          <div className="rounded-2xl bg-white/12 p-4 ring-1 ring-white/20">
            <dt className="text-sm opacity-90">{t('statLivrees')}</dt>
            <dd className="font-display text-4xl font-extrabold text-soleil tabular-nums">
              {tournee.livreesDuJour}
            </dd>
          </div>
        </dl>
      </header>

      <section aria-labelledby="titre-gestes" className="mt-4">
        <h2 id="titre-gestes" className="sr-only">
          {t('gestesTitre')}
        </h2>
        <ol className="grid grid-cols-3 gap-2" data-reveal-cascade>
          {etapes.map(({ cle, Icone }, rang) => (
            <li
              key={cle}
              className="flex flex-col items-center gap-1 rounded-2xl border border-border bg-background p-3 text-center text-xs leading-snug font-semibold sm:text-sm"
            >
              <span className="grid size-9 place-items-center rounded-full bg-soft text-primary">
                <Icone aria-hidden className="size-4" />
              </span>
              <span>
                {rang + 1}. {t(cle)}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {tournee.aLivrer.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-card border border-border bg-background p-8 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-soft text-primary">
            <CheckCircle2 aria-hidden className="size-8" />
          </span>
          <p className="mt-4 font-display text-xl font-bold">{t('aucuneTitre')}</p>
          <p className="mt-1 text-muted-foreground">{t('aucune')}</p>
        </div>
      ) : (
        <ol className="mt-6 space-y-4">
          {tournee.aLivrer.map((commande, rang) => {
            const enRoute = commande.status === 'EN_LIVRAISON';
            const articles = commande.items.reduce((total, ligne) => total + ligne.quantity, 0);
            return (
              <li
                key={commande.id}
                data-reveal
                className={`tournee-arret rounded-card border bg-background p-5 ${enRoute ? 'border-primary' : 'border-border'}`}
              >
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className={`grid size-11 shrink-0 place-items-center rounded-full font-display text-lg font-extrabold ${enRoute ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                  >
                    {rang + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      {t('arret', { n: rang + 1 })} · {commande.number}
                    </p>
                    <p
                      className={`mt-0.5 inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5 text-sm font-bold ${enRoute ? 'bg-soft text-primary' : 'bg-muted text-muted-foreground'}`}
                    >
                      {enRoute ? (
                        <Truck aria-hidden className="size-4" />
                      ) : (
                        <Clock aria-hidden className="size-4" />
                      )}
                      {tStatuts(commande.status)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex gap-3">
                  <MapPin aria-hidden className="mt-1 size-5 shrink-0 text-piment" />
                  <div className="min-w-0">
                    <p className="text-lg leading-snug font-bold">
                      {commande.address.district}, {commande.address.region.name}
                    </p>
                    <p className="text-sm">{commande.address.label}</p>
                    {commande.address.landmark ? (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {t('repere', { repere: commande.address.landmark })}
                      </p>
                    ) : null}
                    {commande.slot ? (
                      <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold">
                        <Clock aria-hidden className="size-4 text-primary" />
                        {t(`creneaux.${commande.slot}`)}
                      </p>
                    ) : null}
                  </div>
                </div>

                <details className="group mt-3 rounded-2xl bg-muted/60 px-4 py-2">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-sm font-semibold">
                    <PackageCheck aria-hidden className="size-4 text-primary" />
                    {t('articles', { n: articles })}
                  </summary>
                  <ul className="pb-2 text-sm text-muted-foreground">
                    {commande.items.map((ligne) => (
                      <li key={ligne.id} className="py-0.5">
                        {ligne.quantity} × {ligne.name}
                      </li>
                    ))}
                  </ul>
                </details>

                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {commande.customer.phone ? (
                    <a
                      href={`tel:${commande.customer.phone}`}
                      className={`${BOUTON} bg-primary text-primary-foreground`}
                    >
                      <Phone aria-hidden className="size-5" />
                      {t('appeler', { nom: commande.customer.firstName ?? '' })}
                    </a>
                  ) : null}
                  {commande.address.lat !== null && commande.address.lng !== null ? (
                    <a
                      href={`geo:${commande.address.lat},${commande.address.lng}`}
                      className={`${BOUTON} border border-border bg-background`}
                    >
                      <Navigation aria-hidden className="size-5 text-primary" />
                      {t('itineraire')}
                    </a>
                  ) : null}
                </div>

                {enRoute ? (
                  <ConfirmationLivraison orderId={commande.id} />
                ) : (
                  <p className="mt-4 flex items-start gap-2 rounded-2xl bg-sable p-3 text-sm">
                    <Clock aria-hidden className="mt-0.5 size-4 shrink-0" />
                    {t('pasEncorePartie')}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
