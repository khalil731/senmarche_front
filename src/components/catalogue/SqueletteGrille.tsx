import { MotifWax } from '@/components/motion/MotifWax';

/**
 * Squelette d'une grille, le temps que le catalogue arrive.
 *
 * Design system § 5 : « squelettes aux motifs wax (pas de spinner gris) ».
 * Les cases reprennent la forme exacte des vignettes et la grille a les mêmes
 * colonnes que la vraie, pour que l'arrivée des produits ne décale rien.
 *
 * Purement décoratif : `aria-hidden`, jamais annoncé. Un lecteur d'écran n'a
 * rien à faire d'un contenu en cours de chargement.
 */
export function SqueletteGrille({
  cle,
  cartes = 8,
}: {
  /** Préfixe unique dans la page, pour les `id` des motifs SVG. */
  cle: string;
  cartes?: number;
}) {
  return (
    <ul
      aria-hidden="true"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
    >
      {Array.from({ length: cartes }, (_, rang) => (
        <li key={rang} className="rounded-card border border-border bg-background p-3">
          <div className="relative aspect-square overflow-hidden rounded-card bg-soft">
            <MotifWax
              cle={`squelette-${cle}-${rang}`}
              echelle={0.45}
              dureeSecondes={90}
              className="text-primary/20"
            />
          </div>
          <div className="mt-3 h-4 w-4/5 rounded-pill bg-muted" />
          <div className="mt-2 h-3 w-2/5 rounded-pill bg-muted" />
          <div className="mt-4 h-5 w-3/5 rounded-pill bg-muted" />
        </li>
      ))}
    </ul>
  );
}
