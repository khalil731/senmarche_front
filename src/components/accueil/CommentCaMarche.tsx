import { Gift, ShieldCheck, ShoppingBasket, Truck } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { SectionAccueil } from '@/components/accueil/SectionAccueil';

const ETAPES = [
  { cle: 'e1', Icone: ShoppingBasket },
  { cle: 'e2', Icone: ShieldCheck },
  { cle: 'e3', Icone: Truck },
  { cle: 'e4', Icone: Gift },
] as const;

/** « Comment ça marche ? » en quatre étapes numérotées. */
export async function CommentCaMarche() {
  const t = await getTranslations('accueil.etapes');

  return (
    <SectionAccueil id="etapes" titre={t('titre')} description={t('description')}>
      <ol className="relative grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <span
          aria-hidden="true"
          className="absolute top-9 right-[12%] left-[12%] hidden h-0.5 bg-[repeating-linear-gradient(90deg,var(--border)_0_10px,transparent_10px_18px)] lg:block"
        />
        {ETAPES.map(({ cle, Icone }, rang) => (
          <li
            key={cle}
            data-reveal
            className="relative rounded-card border border-border bg-background p-5 transition-transform duration-(--dur-micro) motion-safe:hover:-translate-y-1"
            style={{ '--rang': rang } as React.CSSProperties}
          >
            <span className="etape-numero shadow-theme relative flex size-14 items-center justify-center rounded-2xl text-white">
              <Icone aria-hidden className="size-7" strokeWidth={2.1} />
              <span className="absolute -top-2 -right-2 flex size-7 items-center justify-center rounded-pill bg-soleil font-display text-sm font-extrabold text-nuit ring-4 ring-background">
                {rang + 1}
              </span>
            </span>
            <h3 className="mt-4 font-display text-lg font-extrabold">{t(`${cle}t`)}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(`${cle}d`)}</p>
          </li>
        ))}
      </ol>
    </SectionAccueil>
  );
}
