'use client';

import { useMemo, useState } from 'react';

import { Check, Minus, Plus, ShoppingBasket } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { DonneesPlat, ProduitCuisine } from '@/features/cuisine/donnees';
import { usePanier } from '@/features/panier/store';
import { formatFcfa } from '@/lib/money';

type IngredientCuisine = Extract<
  DonneesPlat,
  { etat: 'disponible' }
>['plat']['ingredients'][number];
type LigneCalculee = {
  ingredient: IngredientCuisine;
  produit: ProduitCuisine | null;
  quantite: number;
  paquets: number;
};

function calculerLigne(
  ingredient: IngredientCuisine,
  produit: ProduitCuisine | null,
  personnes: number,
): LigneCalculee {
  const quantite = ingredient.qtyPerPerson * personnes;
  if (!produit) return { ingredient, produit, quantite, paquets: 0 };
  const unitePiece = /pi[eè]ce/i.test(ingredient.unit) || /pi[eè]ce/i.test(produit.saleUnit);
  const capacite = unitePiece ? 1 : produit.unitWeightG;
  const paquets =
    capacite && capacite > 0
      ? Math.max(1, Math.ceil(quantite / capacite))
      : Math.max(1, Math.ceil(quantite));
  return { ingredient, produit, quantite, paquets };
}

export function FicheCuisine({
  plat,
  substituts,
}: {
  plat: Extract<DonneesPlat, { etat: 'disponible' }>['plat'];
  substituts: Record<string, ProduitCuisine>;
}) {
  const t = useTranslations('plat');
  const ajouter = usePanier((etat) => etat.ajouter);
  const [personnes, setPersonnes] = useState(4);
  const [budgetSaisi, setBudgetSaisi] = useState('');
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
        return calculerLigne(ingredient, produit, personnes);
      }),
    [choixSubstitut, personnes, plat.ingredients, substituts],
  );
  const lignesCochees = lignes.filter((ligne) => selection[ligne.ingredient.id]);
  const total = lignesCochees.reduce(
    (somme, ligne) => somme + (ligne.produit ? ligne.produit.price * ligne.paquets : 0),
    0,
  );
  const budget = budgetSaisi === '' ? null : Number(budgetSaisi);
  const depasseBudget = budget !== null && Number.isFinite(budget) && total > budget;

  function choisirPersonnes(valeur: number) {
    setPersonnes(Math.max(1, Math.min(20, valeur)));
  }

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
          <div className="flex items-center gap-3 rounded-pill border border-border bg-background p-1">
            <button
              type="button"
              onClick={() => choisirPersonnes(personnes - 1)}
              disabled={personnes <= 1}
              aria-label={t('moinsPersonne')}
              className="touch-48 rounded-full text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
            >
              <Minus aria-hidden className="mx-auto size-5" />
            </button>
            <label className="min-w-24 text-center text-sm font-semibold">
              <span className="sr-only">{t('personnes')}</span>
              <input
                type="number"
                min={1}
                max={20}
                value={personnes}
                onChange={(event) => choisirPersonnes(Number(event.target.value) || 1)}
                className="w-10 border-0 bg-transparent text-center font-bold outline-none"
              />
              {t('personnes')}
            </label>
            <button
              type="button"
              onClick={() => choisirPersonnes(personnes + 1)}
              disabled={personnes >= 20}
              aria-label={t('plusPersonne')}
              className="touch-48 rounded-full text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
            >
              <Plus aria-hidden className="mx-auto size-5" />
            </button>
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
                    {t('quantiteNecessaire', {
                      quantite: Number(ligne.quantite.toFixed(1)),
                      unite: ingredient.unit,
                    })}
                    {produit
                      ? ` · ${t('unitesAchat', { nombre: ligne.paquets, unite: produit.saleUnit })}`
                      : ` · ${t('indisponible')}`}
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
                  <span className="text-sm font-semibold">
                    {formatFcfa(produit.price * ligne.paquets)}
                  </span>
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
