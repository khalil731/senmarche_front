import { Link } from '@/i18n/navigation';

import { ArrowUpRight, ShoppingBasket, Sparkles } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { SectionAccueil } from '@/components/accueil/SectionAccueil';
import { rayonsAccueil } from '@/features/catalog/accueil';

/**
 * Les rayons de premier niveau, en tuiles photo. Un rayon vide n'est pas
 * montré : il n'y a rien à y acheter.
 */
export async function BlocRayons() {
  const [t, rayons] = await Promise.all([getTranslations('accueil.rayons'), rayonsAccueil()]);
  const visibles = rayons.filter((rayon) => rayon.nombre > 0);
  if (visibles.length === 0) return null;

  return (
    <SectionAccueil id="rayons" titre={t('titre')} description={t('description')}>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {visibles.map((rayon, rang) => (
          <li key={rayon.slug} className="reveler" style={{ '--rang': rang } as React.CSSProperties}>
            <Link
              href={`/${rayon.univers === 'BEAUTE' ? 'beaute' : 'marche'}/${rayon.slug}`}
              data-universe={rayon.univers === 'BEAUTE' ? 'beaute' : 'marche'}
              className="group relative flex aspect-[4/3] flex-col justify-end overflow-hidden rounded-card bg-soft p-3 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:aspect-[5/4] sm:p-4"
            >
              {rayon.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={rayon.image}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-(--ease-out) motion-safe:group-hover:scale-110"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center"
                  style={{ background: 'var(--hero-gradient)' }}
                >
                  {rayon.univers === 'BEAUTE' ? (
                    <Sparkles className="mb-8 size-14 text-white/70" strokeWidth={1.5} />
                  ) : (
                    <ShoppingBasket className="mb-8 size-14 text-white/70" strokeWidth={1.5} />
                  )}
                </span>
              )}
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-[linear-gradient(180deg,transparent_25%,rgb(20_18_31/0.85))]"
              />
              <span className="relative flex items-end justify-between gap-2">
                <span className="min-w-0">
                  <span className="block font-display text-base leading-tight font-extrabold sm:text-lg">
                    {rayon.nom}
                  </span>
                  <span className="text-xs font-semibold opacity-90 sm:text-sm">
                    {t('nombre', { n: rayon.nombre })}
                  </span>
                </span>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-pill bg-white/20 backdrop-blur transition-transform duration-(--dur-micro) motion-safe:group-hover:rotate-45">
                  <ArrowUpRight aria-hidden className="size-5" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </SectionAccueil>
  );
}
