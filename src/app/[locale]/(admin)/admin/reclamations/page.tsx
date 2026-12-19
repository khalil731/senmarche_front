import { Info } from '@/components/admin/Info';
import { MessagesSquare as PageIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Link } from '@/i18n/navigation';
import { TraitementReclamation } from '@/components/admin/TraitementReclamation';
import { rolesSection } from '@/features/admin/navigation';
import { listerReclamations } from '@/features/admin/reclamations';
import { requireRole } from '@/features/auth/roles-serveur';
import { formatFcfa } from '@/lib/money';

export const instant = false;

export default async function PageReclamationsAdmin({
  params,
  searchParams,
}: PageProps<'/[locale]/admin/reclamations'>) {
  const [{ locale }, filtres] = await Promise.all([params, searchParams]);
  const acteur = await requireRole(rolesSection('reclamations'), locale, 'reclamations');

  const toutes = filtres.toutes === '1';
  const [t, reclamations] = await Promise.all([
    getTranslations('admin.reclamations'),
    listerReclamations(!toutes),
  ]);

  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {t('titre')}
        </h1>
      </header>
      <Info texte="Consultez les pièces jointes et la commande avant de rendre une décision." />
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitre')}</p>

      <p className="mt-4">
        <Link
          href={{ pathname: '/admin/reclamations', query: toutes ? {} : { toutes: '1' } }}
          className="touch-48 inline-flex items-center rounded-pill border border-border px-4 font-semibold"
        >
          {toutes ? t('voirOuvertes') : t('voirToutes')}
        </Link>
      </p>

      {reclamations.length === 0 ? (
        <p className="mt-6 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucune')}
        </p>
      ) : (
        <ul className="mt-5 space-y-3">
          {reclamations.map((reclamation) => (
            <li
              key={reclamation.id}
              className="rounded-card border border-border bg-background p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-display font-bold">
                  {reclamation.order.number} · {t(`motifs.${reclamation.kind}`)}
                </p>
                <p className="text-sm font-semibold">{t(`statuts.${reclamation.status}`)}</p>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {reclamation.createdAt.toISOString().slice(0, 16).replace('T', ' ')} ·{' '}
                {reclamation.user.firstName ?? '—'} · {reclamation.user.phone ?? '—'} ·{' '}
                {formatFcfa(reclamation.order.total)}
              </p>
              <p className="mt-3 text-sm">{reclamation.comment}</p>
              {reclamation.photos.length === 0 ? (
                <p className="mt-2 text-xs text-muted-foreground">{t('sansPhoto')}</p>
              ) : (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {reclamation.photos.map((photo, rang) => (
                    <li key={photo}>
                      {/* Ouvrir en grand reste utile : un sachet percé se voit
                          mal dans une vignette de 96 px. */}
                      <a href={photo} rel="noreferrer" target="_blank">
                        {/* Balise native : ces photos ne passent pas par
                            l'optimiseur, qui ne saurait pas les lire — elles
                            ne sont servies qu'aux comptes autorisés. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo}
                          alt={t('photo', { rang: rang + 1 })}
                          loading="lazy"
                          className="size-24 rounded-card border border-border object-cover"
                        />
                      </a>
                    </li>
                  ))}
                </ul>
              )}
              {reclamation.resolution ? (
                <p className="mt-2 text-sm">
                  <strong>{t('decision')} :</strong> {reclamation.resolution}
                </p>
              ) : null}
              <p className="mt-3">
                <Link
                  href={`/admin/commandes/${reclamation.order.id}`}
                  className="text-sm font-semibold underline"
                >
                  {t('voirCommande')}
                </Link>
              </p>
              {reclamation.status === 'DEPOSEE' || reclamation.status === 'EN_EXAMEN'
                ? (!acteur.permissions || acteur.permissions.includes('traiter')) && (
                    <TraitementReclamation claimId={reclamation.id} />
                  )
                : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
