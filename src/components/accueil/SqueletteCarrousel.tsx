import { MotifWax } from '@/components/motion/MotifWax';

/**
 * Squelette d'une rangée de cartes, le temps que le catalogue arrive.
 *
 * Design system § 5 : « squelettes aux motifs wax (pas de spinner gris) ».
 * Les cases reprennent la forme exacte des vignettes — carré d'image, deux
 * lignes de texte, prix — pour que l'arrivée des vraies cartes ne décale rien.
 *
 * Purement décoratif : `aria-hidden`, et jamais annoncé. Un lecteur d'écran
 * n'a rien à faire d'un contenu en cours de chargement.
 */
export function SqueletteCarrousel({
  cle,
  cartes = 4,
}: {
  /** Préfixe unique dans la page, pour les `id` des motifs SVG. */
  cle: string;
  cartes?: number;
}) {
  return (
    <ul aria-hidden="true" className="-mx-4 flex gap-3 overflow-hidden px-4 pb-2 sm:-mx-6 sm:px-6">
      {Array.from({ length: cartes }, (_, rang) => (
        <li key={rang} className="w-[44%] max-w-[220px] shrink-0 sm:w-[200px]">
          <div className="rounded-card border border-border bg-background p-3">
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
          </div>
        </li>
      ))}
    </ul>
  );
}
