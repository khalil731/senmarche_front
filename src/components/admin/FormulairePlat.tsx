'use client';

import { useState, type FormEvent } from 'react';

import { useRouter } from 'next/navigation';

import { Plus, Trash2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ChampsPhotos } from '@/components/media/ChampsPhotos';

import { INGREDIENTS_MAX, NIVEAUX_BUDGET, UNITES_INGREDIENT } from '@/features/admin/plat';
import { enregistrerPlat } from '@/features/admin/plats-action';
import { slugifier } from '@/lib/slug';

type ProduitIngredient = { id: string; name: string; saleUnit: string; slug: string };

type Ingredient = {
  substituteSlugs?: string;
  productId: string;
  qtyPerPerson: number;
  unit: string;
  optional: boolean;
};

export type ValeursPlat = {
  id?: string;
  name: string;
  nameWo: string;
  slug: string;
  description: string;
  prepMinutes: number;
  budgetLevel: string;
  audioWo: string;
  image: string;
  tags: string[];
  isActive: boolean;
  ingredients: Ingredient[];
};

/**
 * Fiche plat et sa liste d'ingrédients (tâche 3.5).
 *
 * Chaque ligne d'ingrédient est un produit du catalogue et une quantité par
 * personne : c'est ce couple que « Je cuisine… » multiplie par le nombre de
 * convives pour remplir le panier. Une ligne vide est refusée côté serveur ;
 * ici on empêche simplement d'en ajouter plus que nécessaire.
 */
export function FormulairePlat({
  permissions,
  valeurs,
  produits,
}: {
  permissions?: import('@/features/admin/permissions').ActionAgent[];
  valeurs: ValeursPlat;
  produits: ProduitIngredient[];
}) {
  const t = useTranslations('admin.plat');
  const router = useRouter();
  const [etat, setEtat] = useState(valeurs);
  const [slugPersonnalise, setSlugPersonnalise] = useState(Boolean(valeurs.slug));
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  function majIngredient(index: number, modifications: Partial<Ingredient>) {
    setEtat((precedent) => ({
      ...precedent,
      ingredients: precedent.ingredients.map((ingredient, rang) =>
        rang === index ? { ...ingredient, ...modifications } : ingredient,
      ),
    }));
  }

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await enregistrerPlat({
        ...(etat.id ? { id: etat.id } : {}),
        name: etat.name,
        nameWo: etat.nameWo || undefined,
        slug: etat.slug || slugifier(etat.name, 'plat'),
        description: etat.description || undefined,
        prepMinutes: etat.prepMinutes,
        budgetLevel: etat.budgetLevel,
        audioWo: etat.audioWo.trim() || undefined,
        image: etat.image || undefined,
        tags: etat.tags.filter((tag) => tag.trim().length > 0),
        isActive: etat.isActive,
        ingredients: etat.ingredients
          .filter((ingredient) => ingredient.productId)
          .map((i) => ({
            ...i,
            substituteSlugs: i.substituteSlugs
              ?.split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          })),
      });
      if (!reponse.success) {
        const connus = [
          'invalid',
          'forbidden',
          'slug-pris',
          'ingredient-double',
          'produit-inconnu',
        ];
        setMessage(t(`erreurs.${connus.includes(reponse.reason) ? reponse.reason : 'erreur'}`));
        return;
      }
      setMessage(t('enregistre'));
      router.push(`/admin/plats/${reponse.id}`);
      router.refresh();
    } catch {
      setMessage(t('erreurs.erreur'));
    } finally {
      setEnCours(false);
    }
  }

  const classeTexte =
    'touch-48 mt-1 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

  return (
    <form
      data-confirmer="Enregistrer cette fiche ?"
      onSubmit={(event) => void envoyer(event)}
      className="mt-6 max-w-3xl"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <p>
          <label htmlFor="d-nom" className="text-sm font-semibold">
            {t('nom')}
          </label>
          <input
            id="d-nom"
            value={etat.name}
            onChange={(event) => {
              const nom = event.target.value;
              setEtat((precedent) => ({
                ...precedent,
                name: nom,
                slug: precedent.id || slugPersonnalise ? precedent.slug : slugifier(nom, ''),
              }));
            }}
            required
            maxLength={120}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="d-slug" className="text-sm font-semibold">
            {t('slug')}
          </label>
          <input
            id="d-slug"
            value={etat.slug}
            onChange={(event) => {
              setSlugPersonnalise(Boolean(event.target.value));
              setEtat({ ...etat, slug: event.target.value });
            }}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            maxLength={80}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="d-nom-wo" className="text-sm font-semibold">
            {t('nomWolof')}
          </label>
          <input
            id="d-nom-wo"
            value={etat.nameWo}
            onChange={(event) => setEtat({ ...etat, nameWo: event.target.value })}
            maxLength={120}
            className={classeTexte}
          />
        </p>
        <p>
          <label className="block text-sm font-semibold">
            {t('audioWo')}
            <input
              type="text"
              inputMode="url"
              value={etat.audioWo}
              className={classeTexte}
              onChange={(e) => setEtat({ ...etat, audioWo: e.target.value })}
            />
          </label>
        </p>
        <p>
          <label htmlFor="d-minutes" className="text-sm font-semibold">
            {t('minutes')}
          </label>
          <input
            id="d-minutes"
            type="number"
            min={1}
            max={600}
            step={1}
            value={etat.prepMinutes}
            onChange={(event) =>
              setEtat({ ...etat, prepMinutes: Math.trunc(Number(event.target.value) || 1) })
            }
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="d-budget" className="text-sm font-semibold">
            {t('budget')}
          </label>
          <select
            id="d-budget"
            value={etat.budgetLevel}
            onChange={(event) => setEtat({ ...etat, budgetLevel: event.target.value })}
            className={classeTexte}
          >
            {NIVEAUX_BUDGET.map((niveau) => (
              <option key={niveau} value={niveau}>
                {t(`budgets.${niveau}`)}
              </option>
            ))}
          </select>
        </p>
      </div>

      <div className="mt-4">
        {(!permissions || permissions.includes('media')) && (
          <ChampsPhotos
            valeurs={etat.image ? [etat.image] : []}
            onChange={(urls) => setEtat({ ...etat, image: urls[0] ?? '' })}
            max={1}
          />
        )}
      </div>

      <p className="mt-4">
        <label htmlFor="d-description" className="text-sm font-semibold">
          {t('description')}
        </label>
        <textarea
          id="d-description"
          value={etat.description}
          onChange={(event) => setEtat({ ...etat, description: event.target.value.slice(0, 2000) })}
          rows={3}
          className="mt-1 w-full rounded-card border border-border bg-background p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
      </p>

      <p className="mt-4">
        <label htmlFor="d-tags" className="text-sm font-semibold">
          {t('tags')}
        </label>
        <input
          id="d-tags"
          value={etat.tags.join(', ')}
          onChange={(event) =>
            setEtat({
              ...etat,
              tags: event.target.value
                .split(',')
                .map((tag) => tag.trim())
                .slice(0, 10),
            })
          }
          className={classeTexte}
        />
      </p>

      <fieldset className="mt-6">
        <legend className="font-display text-lg font-bold">{t('ingredients')}</legend>
        <p className="text-sm text-muted-foreground">{t('ingredientsAide')}</p>

        <ul className="mt-3 space-y-2">
          {etat.ingredients.map((ingredient, index) => (
            <li key={index} className="ingredient rounded-card border border-border">
              <span>
                <label htmlFor={`ing-produit-${index}`} className="text-sm font-semibold">
                  {t('produit')}
                </label>
                <select
                  id={`ing-produit-${index}`}
                  value={ingredient.productId}
                  onChange={(event) => majIngredient(index, { productId: event.target.value })}
                  className="touch-48 w-full rounded-pill border border-border bg-background px-3"
                >
                  <option value="">{t('choisirProduit')}</option>
                  {produits.map((produit) => (
                    <option key={produit.id} value={produit.id}>
                      {produit.name} ({produit.saleUnit})
                    </option>
                  ))}
                </select>
              </span>
              <span>
                <label htmlFor={`ing-qte-${index}`} className="text-sm font-semibold">
                  {t('quantite')}
                </label>
                <input
                  id={`ing-qte-${index}`}
                  type="number"
                  min={0}
                  step="any"
                  value={ingredient.qtyPerPerson}
                  onChange={(event) =>
                    majIngredient(index, { qtyPerPerson: Number(event.target.value) || 0 })
                  }
                  className="touch-48 w-full rounded-pill border border-border bg-background px-3 tabular-nums"
                />
              </span>
              <span>
                <label htmlFor={`ing-unite-${index}`} className="text-sm font-semibold">
                  {t('unite')}
                </label>
                <select
                  id={`ing-unite-${index}`}
                  value={ingredient.unit}
                  onChange={(event) => majIngredient(index, { unit: event.target.value })}
                  className="touch-48 w-full rounded-pill border border-border bg-background px-3"
                >
                  {UNITES_INGREDIENT.map((unite) => (
                    <option key={unite} value={unite}>
                      {t(`unites.${unite}`)}
                    </option>
                  ))}
                </select>
              </span>
              <ChoixSubstituts
                index={index}
                valeur={ingredient.substituteSlugs ?? ''}
                exclu={ingredient.productId}
                produits={produits}
                onChange={(substituteSlugs) => majIngredient(index, { substituteSlugs })}
              />
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={ingredient.optional}
                  onChange={(event) => majIngredient(index, { optional: event.target.checked })}
                  className="size-5 accent-primary"
                />
                {t('facultatif')}
              </label>
              <button
                data-confirmer=""
                type="button"
                onClick={() =>
                  setEtat({
                    ...etat,
                    ingredients: etat.ingredients.filter((_, rang) => rang !== index),
                  })
                }
                className="touch-48 inline-flex items-center gap-1 rounded-pill border border-border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Trash2 aria-hidden className="size-4" />
                {t('retirer')}
              </button>
            </li>
          ))}
        </ul>

        {etat.ingredients.length < INGREDIENTS_MAX ? (
          <button
            type="button"
            onClick={() =>
              setEtat({
                ...etat,
                ingredients: [
                  ...etat.ingredients,
                  { productId: '', qtyPerPerson: 100, unit: 'g', optional: false },
                ],
              })
            }
            className="touch-48 mt-3 inline-flex items-center gap-2 rounded-pill border border-border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Plus aria-hidden className="size-5" />
            {t('ajouterIngredient')}
          </button>
        ) : null}
      </fieldset>

      <label className="mt-5 flex items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={etat.isActive}
          onChange={(event) => setEtat({ ...etat, isActive: event.target.checked })}
          className="size-5 accent-primary"
        />
        {t('actif')}
      </label>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours}
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-6 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {enCours ? t('enregistrement') : t('enregistrer')}
        </button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {message}
        </p>
      </div>
    </form>
  );
}

/**
 * Produits de remplacement d'un ingrédient : choisis dans le catalogue plutôt
 * que tapés à la main. La valeur reste la liste de références séparées par des
 * virgules que l'enregistrement découpe déjà.
 */
function ChoixSubstituts({
  index,
  valeur,
  exclu,
  produits,
  onChange,
}: {
  index: number;
  valeur: string;
  exclu: string;
  produits: ProduitIngredient[];
  onChange: (valeur: string) => void;
}) {
  const t = useTranslations('admin.plat');
  const choisis = valeur
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const nom = (slug: string) => produits.find((p) => p.slug === slug)?.name ?? slug;
  const proposables = produits.filter((p) => p.id !== exclu && !choisis.includes(p.slug));
  return (
    <div className="substituts">
      <label htmlFor={`ing-substitut-${index}`} className="text-sm font-semibold">
        {t('substituts')}
      </label>
      {choisis.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {choisis.map((slug) => (
            <li
              key={slug}
              className="inline-flex items-center gap-1 rounded-pill bg-soft py-1 pr-1 pl-3 text-sm"
            >
              {nom(slug)}
              <button
                type="button"
                aria-label={t('retirerSubstitut', { nom: nom(slug) })}
                onClick={() => onChange(choisis.filter((c) => c !== slug).join(','))}
                className="grid size-8 place-items-center rounded-full hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {choisis.length < 10 ? (
        <select
          id={`ing-substitut-${index}`}
          value=""
          onChange={(event) => {
            if (event.target.value) onChange([...choisis, event.target.value].join(','));
          }}
          className="touch-48 w-full rounded-pill border border-border bg-background px-3"
        >
          <option value="">{t('ajouterSubstitut')}</option>
          {proposables.map((produit) => (
            <option key={produit.id} value={produit.slug}>
              {produit.name} ({produit.saleUnit})
            </option>
          ))}
        </select>
      ) : null}
    </div>
  );
}
