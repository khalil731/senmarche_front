import { Link } from '@/i18n/navigation';

import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { MotsReveles } from '@/components/motion/MotsReveles';

/**
 * Bloc de l'accueil : un titre, une phrase, un lien « tout voir », du contenu.
 *
 * Le titre est relié à la section par `aria-labelledby` : un lecteur d'écran
 * qui saute de région en région annonce « Produits du moment » plutôt qu'une
 * suite de régions anonymes.
 */
export async function SectionAccueil({
  id,
  titre,
  description,
  hrefTout,
  children,
}: {
  id: string;
  titre: string;
  description?: string;
  /** Destination du lien « Tout voir ». Omis = pas de lien. */
  hrefTout?: string;
  children: React.ReactNode;
}) {
  const t = await getTranslations('accueil');
  const idTitre = `titre-${id}`;

  return (
    <section className="mt-12" aria-labelledby={idTitre}>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 id={idTitre} className="font-display text-2xl font-extrabold sm:text-3xl">
            <MotsReveles texte={titre} />
          </h2>
          {description ? (
            <p data-reveal="doux" className="mt-1 text-sm text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>

        {hrefTout ? (
          <Link
            href={hrefTout}
            className="touch-48 inline-flex shrink-0 items-center gap-1 rounded-pill px-3 text-sm font-semibold text-primary transition-colors duration-(--dur-micro) hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {t('toutVoir')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        ) : null}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  );
}
