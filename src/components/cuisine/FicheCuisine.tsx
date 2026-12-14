'use client';

import { useMemo, useState } from 'react';

import { Check, Minus, Plus, ShoppingBasket } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { DonneesPlat, ProduitCuisine } from '@/features/cuisine/donnees';
import { usePanier } from '@/features/panier/store';
import { formatFcfa } from '@/lib/money';

export function FicheCuisine({
  plat,
  substituts,
}: {
  plat: Extract<DonneesPlat, { etat: 'disponible' }>['plat'];
  substituts: Record<string, ProduitCuisine>;
}) {
  const t = useTranslations('plat');
  const ajouter = usePanier((etat) => etat.ajouter);
  const [budgetSaisi, setBudgetSaisi] = useState('');
  const [quantites, setQuantites] = useState<Record<string, number>>(() =>
    Object.fromEntries(plat.ingredients.map((ingredient) => [ingredient.id, 1])),
  );
  const [selection, setSelection] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(plat.ingredients.map((ingredient) => [ingredient.id, true])),
  );
  const [choixSubstitut, setChoixSubstitut] = useState<Record<string, string>>({});
  const [ajoutConfirme, setAjoutConfirme] = useState(false);

  const lignes = useMemo(
    () =>
      plat.ingredients.map((ingredient) => {
        const slugChoisi = choixSubstitut[ingredient.id];
        const produit = slugChoisi ? (substituts[slugChoisi] ?? null) : ingredient.product;
        return {
          ingredient,
          produit,
          paquets: produit ? Math.max(1, Math.min(99, quantites[ingredient.id] ?? 1)) : 0,
        };
      }),
    [choixSubstitut, plat.ingredients, quantites, substituts],
  );
  const lignesCochees = lignes.filter((ligne) => selection[ligne.ingredient.id]);
  const total = lignesCochees.reduce(
    (somme, ligne) => somme + (ligne.produit ? ligne.produit.price * ligne.paquets : 0),
    0,
  );
  const budget = budgetSaisi === '' ? null : Number(budgetSaisi);
  const depasseBudget = budget !== null && Number.isFinite(budget) && total > budget;

  function toutAjouter() {
    for (const ligne of lignesCochees) {
      if (!ligne.produit || ligne.paquets < 1) continue;
      ajouter(
        {
          produitId: ligne.produit.id,
          slug: ligne.produit.slug,
          nom: ligne.produit.name,
          unite: ligne.produit.saleUnit,
          prixUnitaire: ligne.produit.price,
        },
        ligne.paquets,
      );
    }
    setAjoutConfirme(true);
    window.setTimeout(() => setAjoutConfirme(false), 1600);
  }

  return (
    <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <section aria-labelledby="ingredients-titre">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="ingredients-titre" className="font-display text-2xl font-bold">
              {t('ingredientsTitre')}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{t('ingredientsIntro')}</p>
          </div>
        </div>

        <ul className="mt-5 divide-y divide-border rounded-card border border-border bg-background p-0">
          {lignes.map((ligne) => {
            const { ingredient, produit } = ligne;
            const choix = ingredient.substituteSlugs.filter((slug) => substituts[slug]);
            const actif = selection[ingredient.id] ?? true;
            return (
              <li key={ingredient.id} className="flex flex-wrap items-center gap-3 p-4 sm:gap-4">
                <input
                  type="checkbox"
                  checked={actif}
                  onChange={(event) =>
                    setSelection((etat) => ({ ...etat, [ingredient.id]: event.target.checked }))
                  }
                  aria-label={produit?.name ?? t('ingredientIntrouvable')}
                  className="size-5 accent-primary"
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-semibold ${!actif ? 'text-muted-foreground line-through' : ''}`}
                  >
                    {produit?.name ?? t('ingredientIntrouvable')}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {produit ? t('uniteVente', { unite: produit.saleUnit }) : t('indisponible')}
                    {ingredient.optional ? ` · ${t('facultatif')}` : ''}
                  </p>
                  {choix.length ? (
                    <label className="mt-2 inline-flex items-center gap-2 text-sm text-primary">
                      <span>{t('substitut')}</span>
                      <select
                        value={choixSubstitut[ingredient.id] ?? ''}
                        onChange={(event) =>
                          setChoixSubstitut((etat) => ({
                            ...etat,
                            [ingredient.id]: event.target.value,
                          }))
                        }
                        className="min-h-10 rounded-pill border border-border bg-background px-3 text-foreground"
                      >
                        <option value="">{t('ingredientOriginal')}</option>
                        {choix.map((slug) => (
                          <option key={slug} value={slug}>
                            {substituts[slug].name}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}
                </div>
                {produit ? (
                  <div className="flex items-center gap-2">
                    <div className="flex items-center rounded-pill border border-border bg-background">
                      <button type="button" aria-label={t('diminuerQuantite', { nom: produit.name })} disabled={ligne.paquets <= 1} onClick={() => setQuantites((etat) => ({ ...etat, [ingredient.id]: ligne.paquets - 1 }))} className="touch-48 rounded-full text-primary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-primary"><Minus aria-hidden className="mx-auto size-4" /></button>
                      <span aria-live="polite" className="min-w-8 text-center text-sm font-bold">{ligne.paquets}</span>
                      <button type="button" aria-label={t('augmenterQuantite', { nom: produit.name })} disabled={ligne.paquets >= 99} onClick={() => setQuantites((etat) => ({ ...etat, [ingredient.id]: ligne.paquets + 1 }))} className="touch-48 rounded-full text-primary disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-primary"><Plus aria-hidden className="mx-auto size-4" /></button>
                    </div>
                    <span className="text-sm font-semibold">{formatFcfa(produit.price * ligne.paquets)}</span>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="h-fit rounded-card border border-border bg-soft p-5 lg:sticky lg:top-24">
        <h2 className="font-display text-xl font-bold">{t('budgetTitre')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t('budgetAide')}</p>
        <label className="mt-4 block text-sm font-semibold" htmlFor="budget-cuisine">
          {t('budgetLabel')}
        </label>
        <div className="mt-2 flex items-center rounded-card border border-border bg-background px-3 focus-within:outline-2 focus-within:outline-primary">
          <input
            id="budget-cuisine"
            inputMode="numeric"
            type="number"
            min={0}
            step={500}
            value={budgetSaisi}
            onChange={(event) => setBudgetSaisi(event.target.value)}
            placeholder={t('budgetPlaceholder')}
            className="min-h-12 w-full bg-transparent outline-none"
          />
          <span className="text-sm text-muted-foreground">FCFA</span>
        </div>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
          <span className="font-semibold">{t('totalIndicatif')}</span>
          <span className="text-lg font-extrabold">{formatFcfa(total)}</span>
        </div>
        {depasseBudget ? (
          <p role="status" className="mt-2 text-sm font-semibold text-primary">
            {t('budgetDepasse')}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-muted-foreground">{t('totalAvertissement')}</p>
        <button
          type="button"
          onClick={toutAjouter}
          disabled={lignesCochees.length === 0 || lignesCochees.every((ligne) => !ligne.produit)}
          className="touch-48 mt-5 flex w-full items-center justify-center gap-2 rounded-pill bg-primary px-5 py-3 font-bold text-primary-foreground transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-50 motion-safe:active:scale-[0.98]"
        >
          {ajoutConfirme ? (
            <Check aria-hidden className="size-5" />
          ) : (
            <ShoppingBasket aria-hidden className="size-5" />
          )}
          <span>{ajoutConfirme ? t('ajoutePanier') : t('toutAjouter')}</span>
        </button>
      </aside>
    </div>
  );
}
