'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';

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
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => {
          for (const { article, quantite } of articles) ajouter(article, quantite);
          setAjoute(true);
        }}
        className="touch-48 inline-flex items-center gap-2 rounded-pill border border-primary bg-background px-4 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <RotateCcw size={16} aria-hidden />
        {t('recommander')}
      </button>
      {ajoute ? (
        <p role="status" className="w-full text-sm font-semibold">
          {t('ajoute')}{' '}
          <Link href="/panier" className="underline underline-offset-2">
            {t('voirPanier')}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
