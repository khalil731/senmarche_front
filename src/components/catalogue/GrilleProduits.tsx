import { VignetteProduit } from '@/components/shop/VignetteProduit';
import type { ProduitVignette } from '@/features/catalog/vignette';

/**
 * Grille de cartes produits (tâche 1.3).
 *
 * Deux colonnes dès 360 px — c'est le minimum pour comparer deux prix d'un
 * coup d'œil — puis trois, quatre et cinq à mesure que l'écran s'élargit.
 *
 * L'apparition en cascade est plafonnée : à 40 ms par rang (design system § 5),
 * la 24ᵉ carte attendrait près d'une seconde. Au-delà du 9ᵉ rang, tout arrive
 * ensemble ; ça reste une arrivée en douceur sans faire patienter personne.
 */
const RANG_MAX_CASCADE = 8;

export function GrilleProduits({
  produits,
  prixFlash,
}: {
  produits: readonly ProduitVignette[];
  /** `id du produit → prix flash` (voir `features/catalog/flash.ts`). */
  prixFlash: Record<string, number>;
}) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {produits.map((produit, rang) => (
        <li
          data-public={produit.genderTarget}
          key={produit.id}
          className="anim-apparition"
          style={{ '--rang': Math.min(rang, RANG_MAX_CASCADE) } as React.CSSProperties}
        >
          {/* `cle` = identifiant du produit : les motifs SVG des illustrations
              doivent avoir un `id` unique dans le document, et un même produit
              n'apparaît qu'une fois dans une grille. */}
          <VignetteProduit
            produit={produit}
            cle={`grille-${produit.id}`}
            prixFlash={prixFlash[produit.id]}
          />
        </li>
      ))}
    </ul>
  );
}
