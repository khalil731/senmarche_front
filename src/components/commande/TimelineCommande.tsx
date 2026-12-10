'use client';

import { motion, useReducedMotion } from 'motion/react';
import { useTranslations } from 'next-intl';

type Evenement = { status: string; createdAt: string };

export function TimelineCommande({
  evenements,
  locale,
}: {
  evenements: Evenement[];
  locale: 'fr' | 'wo';
}) {
  const t = useTranslations('suiviCommande');
  const reduireMouvement = useReducedMotion() !== false;

  return (
    <ol aria-label={t('etapes')} className="mt-6 space-y-0">
      {evenements.map((evenement, index) => (
        <motion.li
          key={`${evenement.status}-${evenement.createdAt}`}
          initial={reduireMouvement ? false : { opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.24, delay: reduireMouvement ? 0 : index * 0.06 }}
          className="relative flex min-h-20 gap-4 pb-5 last:min-h-0 last:pb-0"
        >
          {index < evenements.length - 1 ? (
            <span aria-hidden="true" className="absolute top-7 left-3 h-full w-px bg-border" />
          ) : null}
          <span
            aria-hidden="true"
            className="relative mt-1 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground"
          >
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="font-semibold">{t(`statuts.${evenement.status}`)}</p>
            <time dateTime={evenement.createdAt} className="text-sm text-muted-foreground">
              {new Intl.DateTimeFormat(locale === 'fr' ? 'fr-SN' : 'wo-SN', {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: 'Africa/Dakar',
              }).format(new Date(evenement.createdAt))}
            </time>
          </div>
        </motion.li>
      ))}
    </ol>
  );
}
