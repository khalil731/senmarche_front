import { Link } from '@/i18n/navigation';

import { ArrowRight, Camera, HandHeart, RotateCcw, TimerReset } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { MotifWax } from '@/components/motion/MotifWax';

/**
 * Les quatre règles actées par la commanditaire le 16 déc. (document 10,
 * § 1) — et elles seules : aucun délai ni garantie non tranchés (§ 6).
 */
const ENGAGEMENTS = [
  { cle: 'a1', Icone: TimerReset },
  { cle: 'a2', Icone: HandHeart },
  { cle: 'a3', Icone: Camera },
  { cle: 'a4', Icone: RotateCcw },
] as const;

export async function NosEngagements() {
  const t = await getTranslations('accueil.engagements');

  return (
    <section
      aria-labelledby="titre-engagements"
      className="relative isolate mt-14 overflow-hidden rounded-[28px] bg-nuit p-5 text-white sm:mt-20 sm:rounded-[36px] sm:p-10 lg:p-14"
    >
      <MotifWax cle="engagements" echelle={1.4} dureeSecondes={110} className="text-white/[0.05]" />
      <div className="relative">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="titre-engagements"
              className="font-display text-[clamp(1.7rem,5vw,2.6rem)] leading-tight font-extrabold"
            >
              {t('titre')}
            </h2>
            <p className="mt-1 text-white/75">{t('description')}</p>
          </div>
          <Link
            href="/remboursement"
            className="touch-48 inline-flex items-center gap-2 rounded-pill px-4 text-sm font-bold text-soleil ring-1 ring-white/20 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {t('lien')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>

        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ENGAGEMENTS.map(({ cle, Icone }, rang) => (
            <li
              key={cle}
              data-reveal
              className="rounded-card bg-white/[0.06] p-5 ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-white/[0.1]"
              style={{ '--rang': rang } as React.CSSProperties}
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-soleil text-nuit">
                <Icone aria-hidden className="size-6" strokeWidth={2.2} />
              </span>
              <h3 className="mt-4 font-display text-lg leading-snug font-extrabold">
                {t(`${cle}t`)}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/75">{t(`${cle}d`)}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
