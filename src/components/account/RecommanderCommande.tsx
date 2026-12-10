'use client';

import { useState } from 'react';

import { Link } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';

import { usePanier } from '@/features/panier/store';
import type { LignePanier } from '@/features/panier/lignes';

export function RecommanderCommande({
  articles,
}: {
  articles: { article: Omit<LignePanier, 'quantite'>; quantite: number }[];
}) {
  const t = useTranslations('profil');
  const [ajoute, setAjoute] = useState(false);
  const ajouter = usePanier((state) => state.ajouter);

  if (!articles.length) return null;

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => {
          for (const { article, quantite } of articles) ajouter(article, quantite);
          setAjoute(true);
        }}
        className="touch-48 rounded-pill border border-primary px-4 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {t('recommander')}
      </button>
      {ajoute ? (
        <p role="status" className="mt-2 text-sm font-semibold">
          {t('ajoute')}{' '}
          <Link href="/panier" className="underline underline-offset-2">
            {t('voirPanier')}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
