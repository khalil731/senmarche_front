import { ArrowUpDown, Check, Leaf, SlidersHorizontal, Tag } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { FormulaireFiltres } from '@/components/catalogue/FormulaireFiltres';
import { LienEffacer } from '@/components/catalogue/LienEffacer';
import {
  CHAMPS_FILTRE,
  TRIS,
  aMoinsUnFiltre,
  versUrl,
  type FiltresCatalogue,
} from '@/features/catalog/filtres';
import { PLUS_PETITE_PIECE_FCFA } from '@/lib/money';

/**
 * Barre de tri et de filtres d'une grille (tâche 1.3).
 *
 * Champs rendus côté serveur, dans un formulaire GET : l'état est dans l'URL,
 * les valeurs affichées viennent de l'URL, et il n'y a donc rien à
 * resynchroniser au retour arrière (voir `FormulaireFiltres`).
 *
 * Le tri reste toujours visible. Sur téléphone, le prix et les cases sont
 * repliés derrière « Prix et filtres » (18 déc.) : dépliés, ils occupaient
 * tout le premier écran et cachaient les produits. Le nombre de filtres
 * actifs est affiché sur le bouton, pour qu'un filtre posé ne soit jamais
 * invisible.
 */
export async function BarreFiltres({
  filtres,
  chemin,
  univers,
}: {
  filtres: FiltresCatalogue;
  univers: 'marche' | 'beaute';
  /** Chemin de la grille courante, pour le lien « Tout effacer ». */
  chemin: string;
}) {
  const t = await getTranslations('catalogue');
  const nombreFiltres = [
    filtres.prixMin !== undefined,
    filtres.prixMax !== undefined,
    filtres.local,
    filtres.promo,
    filtres.gie,
  ].filter(Boolean).length;

  return (
    <FormulaireFiltres libelleRegion={t('filtresLabel')}>
      <Champ libelle={t('triLabel')} icone={<ArrowUpDown aria-hidden className="size-4" />}>
        <select
          name={CHAMPS_FILTRE.tri}
          defaultValue={filtres.tri}
          className="touch-48 w-full rounded-pill border border-border bg-background px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {TRIS.map((tri) => (
            <option key={tri} value={tri}>
              {t(`tri.${tri}`)}
            </option>
          ))}
        </select>
      </Champ>

      {/* Téléphone : prix et cases passent dans un volet, pour que les
          produits restent visibles sans défiler. À partir de la tablette, le
          volet est toujours ouvert et son en-tête masqué (voir globals.css). */}
      <details className="filtres-plus w-full md:w-auto md:flex-1" data-filtres-plus>
        <summary className="touch-48 inline-flex cursor-pointer items-center gap-2 rounded-pill border border-border px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
          <SlidersHorizontal aria-hidden className="size-4" />
          {t('plusDeFiltres')}
          {nombreFiltres > 0 ? (
            <span className="flex size-6 items-center justify-center rounded-pill bg-primary text-xs font-bold text-primary-foreground">
              {nombreFiltres}
            </span>
          ) : null}
        </summary>
        <div className="mt-3 flex flex-wrap items-end gap-3 md:mt-0">
      {/* `fieldset` : les deux bornes forment un seul réglage, et un lecteur
          d'écran annonce « Prix » avant « minimum » / « maximum ». */}
      <fieldset className="min-w-[14rem] flex-1">
        <legend className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          {t('prixLabel')}
        </legend>
        <div className="flex items-center gap-2">
          <BorneDePrix
            nom={CHAMPS_FILTRE.prixMin}
            libelle={t('prixMin')}
            valeur={filtres.prixMin}
          />
          <span aria-hidden className="text-muted-foreground">
            —
          </span>
          <BorneDePrix
            nom={CHAMPS_FILTRE.prixMax}
            libelle={t('prixMax')}
            valeur={filtres.prixMax}
          />
        </div>
      </fieldset>

      {univers === 'marche' ? <Case
          nom={CHAMPS_FILTRE.local}
          libelle={t('localLabel')}
          coche={filtres.local}
          icone={<Leaf aria-hidden className="size-4 text-primary" />}
        /> : null}
      <Case
        nom={CHAMPS_FILTRE.promo}
        libelle={t('promoLabel')}
        coche={filtres.promo}
        icone={<Tag aria-hidden className="size-4 text-piment" />}
      />
      {univers === 'marche' ? <Case
          nom={CHAMPS_FILTRE.gie}
          libelle={t('gieLabel')}
          coche={filtres.gie}
          icone={<span aria-hidden className="text-base">🤝</span>}
        /> : null}

      {/* Reste utile même quand le JS applique tri et cases tout seul : c'est
          lui qui valide les bornes de prix, et le seul chemin sans JS. */}
      <button
        type="submit"
        className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-semibold text-primary-foreground transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:hover:-translate-y-0.5"
      >
        <Check aria-hidden className="size-5" />
        {t('appliquer')}
      </button>
        </div>
      </details>

      {aMoinsUnFiltre(filtres) ? (
        <LienEffacer href={versUrl(chemin, { tri: filtres.tri })} libelle={t('effacer')} />
      ) : null}
    </FormulaireFiltres>
  );
}

/** Un libellé au-dessus de son champ, avec l'icône qui va avec (règle n° 7). */
function Champ({
  libelle,
  icone,
  children,
}: {
  libelle: string;
  icone: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <label className="min-w-[12rem] flex-1">
      <span className="mb-1 flex items-center gap-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {icone}
        {libelle}
      </span>
      {children}
    </label>
  );
}

/**
 * Une borne de prix. `inputMode="numeric"` fait sortir le pavé chiffré sur
 * téléphone, et le pas de 5 FCFA correspond à la plus petite pièce en
 * circulation : proposer 1 F n'aurait pas de sens au marché.
 */
function BorneDePrix({
  nom,
  libelle,
  valeur,
}: {
  nom: string;
  libelle: string;
  valeur: number | undefined;
}) {
  return (
    <label className="flex-1">
      <span className="sr-only">{libelle}</span>
      <input
        type="number"
        name={nom}
        defaultValue={valeur ?? ''}
        placeholder={libelle}
        min={0}
        step={PLUS_PETITE_PIECE_FCFA}
        inputMode="numeric"
        className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      />
    </label>
  );
}

/** Case à cocher à cible large : toute la pastille est cliquable (≥ 48 px). */
function Case({
  nom,
  libelle,
  coche,
  icone,
}: {
  nom: string;
  libelle: string;
  coche: boolean;
  icone: React.ReactNode;
}) {
  return (
    <label
      className={`touch-48 inline-flex cursor-pointer items-center gap-2 rounded-pill border px-4 font-semibold transition-colors duration-(--dur-micro) has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary ${
        coche ? 'border-primary bg-soft' : 'border-border bg-background hover:bg-soft'
      }`}
    >
      <input
        type="checkbox"
        name={nom}
        // La seule valeur qui vaut « oui » dans l'URL (voir `filtres.ts`).
        value="1"
        defaultChecked={coche}
        className="size-5 accent-primary"
      />
      {icone}
      {libelle}
    </label>
  );
}
