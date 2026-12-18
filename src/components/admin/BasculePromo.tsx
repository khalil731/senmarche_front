'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { basculerPromo } from '@/features/admin/promotions-action';

/** Active ou désactive un code promo en un geste (tâche 3.9). */
export function BasculePromo({ id, actif }: { id: string; actif: boolean }) {
  const t = useTranslations('admin.promotions');
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);

  return (
    <button data-confirmer=""
      type="button"
      disabled={enCours}
      onClick={() => {
        setEnCours(true);
        void basculerPromo({ id })
          .then(() => router.refresh())
          .finally(() => setEnCours(false));
      }}
      className="touch-48 inline-flex items-center rounded-pill border border-border px-4 text-sm font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {actif ? t('desactiver') : t('activer')}
    </button>
  );
}
