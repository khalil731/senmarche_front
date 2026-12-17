import { Link } from '@/i18n/navigation';
import { getTranslations } from 'next-intl/server';

import { VignettePartenaire } from '@/components/partners/VignettePartenaire';
import {
  PARTENAIRES_APERCU,
  compterPartenairesPublics,
  listerPartenairesPublics,
} from '@/features/partners/public';

/**
 * Aperçu de l'annuaire sur l'accueil (tâche 1.10).
 *
 * Six profils seulement : l'accueil doit rester léger sur un téléphone d'entrée
 * de gamme, et l'annuaire complet a sa page. Le lien « voir tous » n'apparaît
 * que s'il y a réellement plus à voir.
 */
export async function BlocPartenaires() {
  const [partenaires, total, t] = await Promise.all([
    listerPartenairesPublics(PARTENAIRES_APERCU),
    compterPartenairesPublics(),
    getTranslations('partenaires'),
  ]);
  if (!partenaires.length) return null;

  return (
    <section className="mt-12" aria-labelledby="partenaires-titre">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="partenaires-titre" className="font-display text-2xl font-extrabold sm:text-3xl">
            {t('annuaireTitre')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('annuaireIntro')}</p>
        </div>
        {total > partenaires.length ? (
          <Link
            href="/partenaires"
            className="touch-48 inline-flex items-center rounded-pill border border-border px-5 text-sm font-semibold hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('voirTous')}
          </Link>
        ) : null}
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {partenaires.map((partenaire) => (
          <li key={partenaire.id}>
            <VignettePartenaire partenaire={partenaire} />
          </li>
        ))}
      </ul>
    </section>
  );
}
