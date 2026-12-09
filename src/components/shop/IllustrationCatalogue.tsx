import { MotifWax } from '@/components/motion/MotifWax';
import { cn } from '@/lib/utils';

/**
 * Vignette illustrée générée par l'app, en attendant les vraies photos.
 *
 * Les photos de produits et de plats sont à produire (docs/07, § 2.3 et § 2.4,
 * saisie du catalogue en tâche 4.8). D'ici là, pointer les chemins de
 * `data/*.json` donnerait 64 images cassées : on dessine donc un carré au
 * motif wax portant l'initiale, ce que le même document prévoit explicitement
 * (« placeholders illustrés générés par l'app »).
 *
 * Les couleurs viennent de `bg-soft` / `text-primary`, donc du thème courant
 * (règle n° 6).
 */
export function IllustrationCatalogue({
  nom,
  cle,
  className,
}: {
  nom: string;
  /** Identifiant unique dans la page, pour l'`id` du motif SVG. */
  cle: string;
  className?: string;
}) {
  // Première lettre « visible » : on saute un éventuel espace ou guillemet.
  const initiale = [...nom.trim()][0]?.toLocaleUpperCase('fr-SN') ?? '?';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative isolate flex aspect-square items-center justify-center overflow-hidden rounded-card bg-soft',
        className,
      )}
    >
      <MotifWax cle={cle} echelle={0.45} dureeSecondes={90} className="text-primary/20" />
      <span className="relative font-display text-4xl font-extrabold text-primary/60">
        {initiale}
      </span>
    </div>
  );
}
