'use client';

import { useState, type FormEvent } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { ChampsPhotos } from '@/components/media/ChampsPhotos';

import { enregistrerProduit } from '@/features/admin/produits-action';
import { IMAGES_MAX, STATUTS_PRODUIT, UNIVERS, droitsProduit } from '@/features/admin/produit';
import { slugifier } from '@/lib/slug';

export type ValeursProduit = {
  id?: string;
  name: string;
  nameWo: string;
  slug: string;
  description: string;
  universe: string;
  categoryId: string;
  partnerId: string;
  price: number;
  costPrice: number | null;
  compareAt: number | null;
  saleUnit: string;
  unitWeightG: number | null;
  stock: number;
  isLocal: boolean;
  isFeatured: boolean;
  isActive: boolean;
  status: string;
  seasonMonths: number[];
  images: string[];
  genderTarget: string;
};

/**
 * Fiche produit (tâche 3.4).
 *
 * Écrit à la main, état React + Server Action (règle n° 11) : le même schéma
 * Zod valide ici et là-bas. Les champs de prix et de publication sont retirés
 * de l'écran quand le rôle ne les autorise pas — mieux vaut ne pas les montrer
 * que les montrer grisés, et de toute façon l'action les ignorerait.
 *
 * **Images** : on saisit des URL `https`. Le téléversement Cloudinary de la
 * tâche 3.4 attend sa dépendance (voir `docs/03_SPRINTS.md`).
 */
export function FormulaireProduit({
  permissions,
  valeurs,
  categories,
  partenaires,
  roles,
}: {
  permissions?: import('@/features/admin/permissions').ActionAgent[];
  valeurs: ValeursProduit;
  categories: { id: string; name: string; universe: string }[];
  partenaires: { id: string; name: string; status: string }[];
  roles: string[];
}) {
  const t = useTranslations('admin.produit');
  const router = useRouter();
  const droits = permissions
    ? { peutFixerPrix: permissions.includes('prix'), peutPublier: permissions.includes('publier') }
    : droitsProduit(roles);

  const [etat, setEtat] = useState(valeurs);
  const [slugPersonnalise, setSlugPersonnalise] = useState(Boolean(valeurs.slug));
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  function champ<K extends keyof ValeursProduit>(cle: K, valeur: ValeursProduit[K]) {
    setEtat((precedent) => ({ ...precedent, [cle]: valeur }));
  }

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await enregistrerProduit({
        ...(etat.id ? { id: etat.id } : {}),
        name: etat.name,
        nameWo: etat.nameWo || undefined,
        slug: etat.slug || slugifier(etat.name, 'produit'),
        description: etat.description || undefined,
        universe: etat.universe,
        categoryId: etat.categoryId,
        partnerId: etat.partnerId || undefined,
        price: etat.price,
        costPrice: etat.costPrice ?? undefined,
        compareAt: etat.compareAt ?? undefined,
        saleUnit: etat.saleUnit,
        unitWeightG: etat.unitWeightG ?? undefined,
        stock: etat.stock,
        isLocal: etat.isLocal,
        isFeatured: etat.isFeatured,
        isActive: etat.isActive,
        status: etat.status,
        seasonMonths: etat.seasonMonths,
        images: etat.images.filter((url) => url.trim().length > 0),
        genderTarget: etat.genderTarget || undefined,
      });
      if (!reponse.success) {
        // `t()` lève sur une clé inconnue : on ne lui passe que des motifs listés.
        const connus = ['invalid', 'forbidden', 'introuvable', 'prix-manquant', 'slug-pris'];
        setMessage(t(`erreurs.${connus.includes(reponse.reason) ? reponse.reason : 'erreur'}`));
        return;
      }
      setMessage(t('enregistre'));
      router.push(`/admin/produits/${reponse.id}`);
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
          <label htmlFor="p-nom" className="text-sm font-semibold">
            {t('nom')}
          </label>
          <input
            id="p-nom"
            value={etat.name}
            onChange={(event) => {
              const nom = event.target.value;
              champ('name', nom);
              if (!etat.id && !slugPersonnalise) champ('slug', slugifier(nom, ''));
            }}
            required
            maxLength={120}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="p-slug" className="text-sm font-semibold">
            {t('slug')}
          </label>
          <input
            id="p-slug"
            value={etat.slug}
            onChange={(event) => {
              setSlugPersonnalise(Boolean(event.target.value));
              champ('slug', event.target.value);
            }}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            maxLength={80}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="p-nom-wo" className="text-sm font-semibold">
            {t('nomWolof')}
          </label>
          <input
            id="p-nom-wo"
            value={etat.nameWo}
            onChange={(event) => champ('nameWo', event.target.value)}
            maxLength={120}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="p-unite" className="text-sm font-semibold">
            {t('unite')}
          </label>
          <input
            id="p-unite"
            value={etat.saleUnit}
            onChange={(event) => champ('saleUnit', event.target.value)}
            required
            maxLength={24}
            placeholder={t('unitePlaceholder')}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="p-univers" className="text-sm font-semibold">
            {t('univers')}
          </label>
          <select
            id="p-univers"
            value={etat.universe}
            onChange={(event) => champ('universe', event.target.value)}
            className={classeTexte}
          >
            {UNIVERS.map((valeur) => (
              <option key={valeur} value={valeur}>
                {t(`univers_${valeur}`)}
              </option>
            ))}
          </select>
        </p>
        <p>
          <label htmlFor="p-categorie" className="text-sm font-semibold">
            {t('categorie')}
          </label>
          <select
            id="p-categorie"
            value={etat.categoryId}
            onChange={(event) => champ('categoryId', event.target.value)}
            required
            className={classeTexte}
          >
            <option value="">{t('choisir')}</option>
            {categories
              .filter((categorie) => categorie.universe === etat.universe)
              .map((categorie) => (
                <option key={categorie.id} value={categorie.id}>
                  {categorie.name}
                </option>
              ))}
          </select>
        </p>
        <p>
          <label htmlFor="p-fournisseur" className="text-sm font-semibold">
            {t('fournisseur')}
          </label>
          <select
            id="p-fournisseur"
            value={etat.partnerId}
            onChange={(event) => champ('partnerId', event.target.value)}
            className={classeTexte}
          >
            <option value="">{t('sansFournisseur')}</option>
            {partenaires.map((partenaire) => (
              <option key={partenaire.id} value={partenaire.id}>
                {partenaire.name}
                {partenaire.status === 'VALIDE' ? '' : ` · ${t('fournisseurNonValide')}`}
              </option>
            ))}
          </select>
        </p>
        <p>
          <label htmlFor="p-stock" className="text-sm font-semibold">
            {t('stock')}
          </label>
          <input
            id="p-stock"
            disabled={!!permissions && !permissions.includes('stock')}
            type="number"
            min={0}
            step={1}
            value={etat.stock}
            onChange={(event) => champ('stock', Math.trunc(Number(event.target.value) || 0))}
            className={classeTexte}
          />
        </p>

        {droits.peutFixerPrix ? (
          <>
            <p>
              <label htmlFor="p-prix" className="text-sm font-semibold">
                {t('prix')}
              </label>
              <input
                id="p-prix"
                type="number"
                min={0}
                step={1}
                value={etat.price}
                onChange={(event) => champ('price', Math.trunc(Number(event.target.value) || 0))}
                className={classeTexte}
              />
            </p>
            <p>
              <label htmlFor="p-barre" className="text-sm font-semibold">
                {t('prixBarre')}
              </label>
              <input
                id="p-barre"
                type="number"
                min={0}
                step={1}
                value={etat.compareAt ?? ''}
                onChange={(event) =>
                  champ(
                    'compareAt',
                    event.target.value === '' ? null : Math.trunc(Number(event.target.value) || 0),
                  )
                }
                className={classeTexte}
              />
            </p>
          </>
        ) : (
          <p className="rounded-card bg-soft p-3 text-sm text-muted-foreground sm:col-span-2">
            {t('prixReserve')}
          </p>
        )}

        <p>
          <label htmlFor="p-achat" className="text-sm font-semibold">
            {t('prixAchat')}
          </label>
          <input
            id="p-achat"
            type="number"
            min={0}
            step={1}
            value={etat.costPrice ?? ''}
            onChange={(event) =>
              champ(
                'costPrice',
                event.target.value === '' ? null : Math.trunc(Number(event.target.value) || 0),
              )
            }
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="p-poids" className="text-sm font-semibold">
            {t('poidsUnitaire')}
          </label>
          <input
            id="p-poids"
            type="number"
            min={0}
            step={1}
            value={etat.unitWeightG ?? ''}
            onChange={(event) =>
              champ(
                'unitWeightG',
                event.target.value === '' ? null : Math.trunc(Number(event.target.value) || 0),
              )
            }
            className={classeTexte}
          />
        </p>
      </div>

      <p className="mt-4">
        <label htmlFor="p-description" className="text-sm font-semibold">
          {t('description')}
        </label>
        <textarea
          id="p-description"
          value={etat.description}
          onChange={(event) => champ('description', event.target.value.slice(0, 2000))}
          rows={4}
          className="mt-1 w-full rounded-card border border-border bg-background p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
      </p>

      <fieldset className="mt-4">
        <legend className="sr-only">{t('images')}</legend>
        {(!permissions || permissions.includes('media')) && (
          <ChampsPhotos
            valeurs={etat.images.filter((url) => url.trim().length > 0)}
            onChange={(urls) => champ('images', urls)}
            max={IMAGES_MAX}
          />
        )}
      </fieldset>

      <div className="mt-5 flex flex-wrap gap-4">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={etat.isActive}
            onChange={(event) => champ('isActive', event.target.checked)}
            className="size-5 accent-primary"
          />
          {t('actif')}
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={etat.isLocal}
            onChange={(event) => champ('isLocal', event.target.checked)}
            className="size-5 accent-primary"
          />
          {t('local')}
        </label>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={etat.isFeatured}
            onChange={(event) => champ('isFeatured', event.target.checked)}
            className="size-5 accent-primary"
          />
          {t('misEnAvant')}
        </label>
      </div>

      {droits.peutPublier ? (
        <p className="mt-4 max-w-xs">
          <label htmlFor="p-statut" className="text-sm font-semibold">
            {t('statut')}
          </label>
          <select
            id="p-statut"
            value={etat.status}
            onChange={(event) => champ('status', event.target.value)}
            className={classeTexte}
          >
            {STATUTS_PRODUIT.map((valeur) => (
              <option key={valeur} value={valeur}>
                {t(`statuts.${valeur}`)}
              </option>
            ))}
          </select>
        </p>
      ) : (
        <p className="mt-4 rounded-card bg-soft p-3 text-sm text-muted-foreground">
          {t('publicationReservee')}
        </p>
      )}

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
