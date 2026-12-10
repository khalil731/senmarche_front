'use client';

import { useState } from 'react';

import { Minus, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { BoutonAjouterPanier } from '@/components/shop/BoutonAjouterPanier';
import { QUANTITE_MAX_PAR_LIGNE } from '@/features/panier/lignes';
import { formatFcfa } from '@/lib/money';

/** Quantité choisie puis ajout au panier, avec total indicatif en FCFA. */
export function CommandeProduit({
  produitId,
  slug,
  nom,
  unite,
  prixUnitaire,
}: {
  produitId: string;
  slug: string;
  nom: string;
  unite: string;
  prixUnitaire: number;
}) {
  const t = useTranslations('produit');
  const [quantite, setQuantite] = useState(1);

  return (
    <div className="mt-6 rounded-card border border-border bg-background p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">{t('uniteVente')}</p>
          <p className="font-semibold">{t('unite', { unite })}</p>
        </div>

        <div className="flex items-center gap-2">
          <span id="quantite-produit-label" className="text-sm font-semibold">
            {t('quantite')}
          </span>
          <div className="flex items-center rounded-pill border border-border">
            <button
              type="button"
              aria-label={t('diminuerQuantite')}
              onClick={() => setQuantite((valeur) => Math.max(1, valeur - 1))}
              disabled={quantite <= 1}
              className="touch-48 flex items-center justify-center rounded-l-pill focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
            >
              <Minus aria-hidden className="size-5" />
            </button>
            <output aria-live="polite" className="min-w-10 text-center font-bold tabular-nums">
              {quantite}
            </output>
            <button
              type="button"
              aria-label={t('augmenterQuantite')}
              onClick={() => setQuantite((valeur) => Math.min(QUANTITE_MAX_PAR_LIGNE, valeur + 1))}
              disabled={quantite >= QUANTITE_MAX_PAR_LIGNE}
              className="touch-48 flex items-center justify-center rounded-r-pill focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
            >
              <Plus aria-hidden className="size-5" />
            </button>
          </div>
        </div>
      </div>

      <p className="mt-4 flex items-baseline justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm text-muted-foreground">{t('totalIndicatif')}</span>
        <span aria-live="polite" className="font-display text-xl font-extrabold tabular-nums">
          {formatFcfa(prixUnitaire * quantite)}
        </span>
      </p>

      <BoutonAjouterPanier
        produitId={produitId}
        slug={slug}
        nom={nom}
        unite={unite}
        prixUnitaire={prixUnitaire}
        quantite={quantite}
        texteAction={t('ajouterAction')}
        className="mt-4 w-full px-5 font-bold"
      />
    </div>
  );
}
