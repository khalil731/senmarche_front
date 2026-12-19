import { Link } from '@/i18n/navigation';

import { ArrowRight, Gift, MapPin, Sparkles } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { MotifWax } from '@/components/motion/MotifWax';
import { regionsLivraison } from '@/features/catalog/accueil';

/**
 * Deux cartes côte à côte : la fidélité, et où l'on livre.
 * Aucun barème de points n'est écrit ici (document 10, § 6).
 */
export async function TerangaEtLivraison() {
  const [t, regions] = await Promise.all([getTranslations('accueil'), regionsLivraison()]);

  return (
    <section className="mt-14 grid gap-4 sm:mt-20 lg:grid-cols-[1.15fr_1fr]">
      <article
        aria-labelledby="titre-teranga"
        data-reveal="gauche"
        className="relative isolate overflow-hidden rounded-[28px] p-6 text-white sm:p-10"
        style={{ background: 'var(--gradient-teranga)' }}
      >
        <MotifWax cle="teranga" echelle={0.9} dureeSecondes={70} className="text-white/10" />
        <span
          aria-hidden="true"
          className="anim-flottement absolute -right-6 -bottom-8 flex size-40 items-center justify-center rounded-pill bg-white/15 sm:size-52"
          style={{ '--duree': '7s' } as React.CSSProperties}
        >
          <Gift className="size-20 text-white/80 sm:size-24" strokeWidth={1.6} />
        </span>
        <div className="relative max-w-md">
          <p className="inline-flex items-center gap-1.5 rounded-pill bg-white/20 px-3 py-1 text-xs font-bold tracking-wide uppercase">
            <Sparkles aria-hidden className="size-4" />
            {t('teranga.badge')}
          </p>
          <h2
            id="titre-teranga"
            className="mt-4 font-display text-3xl font-extrabold text-nuit sm:text-4xl"
          >
            {t('teranga.titre')}
          </h2>
          <p className="mt-3 leading-relaxed font-medium text-nuit/85">{t('teranga.texte')}</p>
          <Link
            href="/compte/fidelite"
            className="touch-48 mt-6 inline-flex items-center gap-2 rounded-pill bg-nuit px-6 font-display font-extrabold text-white transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nuit motion-safe:hover:-translate-y-0.5"
          >
            {t('teranga.action')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </div>
      </article>

      <article
        aria-labelledby="titre-livraison"
        data-reveal="droite"
        className="relative overflow-hidden rounded-[28px] border border-border bg-background p-6 sm:p-10"
      >
        <h2 id="titre-livraison" className="font-display text-2xl font-extrabold sm:text-3xl">
          {t('livraison.titre')}
        </h2>
        <p className="mt-2 leading-relaxed text-muted-foreground">{t('livraison.texte')}</p>

        {regions.length ? (
          <ul className="mt-5 flex flex-wrap gap-2">
            {regions.map((region) => (
              <li
                key={region.id}
                className={`inline-flex items-center gap-2 rounded-pill px-3.5 py-2 text-sm font-bold ${
                  region.etat === 'AVAILABLE'
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-dashed border-border text-muted-foreground'
                }`}
              >
                {region.etat === 'AVAILABLE' ? (
                  <span className="relative flex size-2.5 text-soleil">
                    <span className="point-dakar size-2.5 rounded-pill bg-soleil" />
                  </span>
                ) : (
                  <MapPin aria-hidden className="size-4" />
                )}
                {region.nom}
                <span className="font-semibold opacity-80">
                  ·{' '}
                  {region.etat === 'AVAILABLE' ? t('livraison.disponible') : t('livraison.bientot')}
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        <Link
          href="/livraison"
          className="touch-48 mt-6 inline-flex items-center gap-2 rounded-pill px-1 font-bold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('livraison.action')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      </article>
    </section>
  );
}
