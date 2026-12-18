'use client';

import { useState } from 'react';

import { Check, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { usePanier } from '@/features/panier/store';
import { origineDuVol, volerVersPanier } from '@/features/panier/vol';
import { cn } from '@/lib/utils';

/** Durée d'affichage de la coche de confirmation, en millisecondes. */
const DUREE_CONFIRMATION = 1200;

/**
 * Bouton « + » rond d'une carte produit (design system § 4).
 *
 * Il fait trois choses dans cet ordre : ajouter la ligne au panier, lancer le
 * vol de la photo vers l'icône panier, puis afficher une coche. L'ajout passe
 * en premier **volontairement** — si l'animation est désactivée ou échoue,
 * l'article est quand même au panier.
 *
 * Le libellé est en `sr-only` et non absent : règle n° 7 de CLAUDE.md, une
 * icône nue n'est pas une action compréhensible. Le « + » est universel sur une
 * carte produit, mais il doit rester annonçable par un lecteur d'écran.
 */
export function BoutonAjouterPanier({
  produitId,
  slug,
  nom,
  unite,
  prixUnitaire,
  quantite = 1,
  cleVol,
  texteAction,
  className,
}: {
  produitId: string;
  slug: string;
  nom: string;
  unite: string;
  prixUnitaire: number;
  /** Nombre d'unités à ajouter depuis une fiche produit. */
  quantite?: number;
  /**
   * Clé de l'élément à faire voler — celle portée par l'illustration de la
   * carte (voir `ATTRIBUT_ORIGINE_VOL`). Ce n'est pas l'identifiant du produit :
   * un même produit peut figurer deux fois dans une page, et c'est bien *sa*
   * photo qui doit s'envoler, pas celle de l'autre carte.
   */
  cleVol?: string;
  /** Texte visible pour le bouton principal de la fiche produit. */
  texteAction?: string;
  className?: string;
}) {
  const t = useTranslations('produit');
  const ajouter = usePanier((etat) => etat.ajouter);
  const [confirme, setConfirme] = useState(false);

  return (
    <button
      type="button"
      aria-label={
        texteAction
          ? t('ajouterQuantiteAuPanier', { nom, quantite })
          : t('ajouterAuPanier', { nom })
      }
      onClick={(evenement) => {
        /* La carte est un lien étiré : sans ça, ajouter au panier naviguerait
           aussi vers la fiche produit. */
        evenement.preventDefault();
        evenement.stopPropagation();

        ajouter({ produitId, slug, nom, unite, prixUnitaire }, quantite);

        window.dispatchEvent(new CustomEvent('retour',{detail:nom+' · Ajout au panier confirmé'}))
        setConfirme(true);
        window.setTimeout(() => setConfirme(false), DUREE_CONFIRMATION);

        void volerVersPanier(cleVol ? origineDuVol(cleVol) : null);
      }}
      className={cn(
        'touch-48 shadow-theme relative z-10 flex shrink-0 items-center justify-center gap-2 rounded-pill bg-primary text-primary-foreground transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:active:scale-95',
        className,
      )}
    >
      {confirme ? (
        <Check aria-hidden className="size-6" strokeWidth={3} />
      ) : (
        <Plus aria-hidden className="size-6" strokeWidth={3} />
      )}
      {texteAction ? <span>{texteAction}</span> : null}
      {/* Annoncé au lecteur d'écran à la place de l'icône, qui change. */}
      <span aria-live="polite" className="sr-only">
        {confirme
          ? texteAction
            ? t('ajouteQuantiteAuPanier', { nom, quantite })
            : t('ajouteAuPanier', { nom })
          : ''}
      </span>
    </button>
  );
}
