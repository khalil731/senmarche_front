import { MotifWax } from '@/components/motion/MotifWax';
import { ATTRIBUT_ORIGINE_VOL } from '@/features/panier/vol';
import { cn } from '@/lib/utils';

export function IllustrationCatalogue({
  nom,
  photoUrl,
  cle,
  origineDuVol,
  className,
}: {
  nom: string;
  photoUrl?: string;
  /** Identifiant unique dans la page, pour l'`id` du motif SVG. */
  cle: string;
  /**
   * Marque cette illustration comme l'élément à faire voler vers le panier
   * (tâche 1.4). Absent partout où il n'y a rien à mettre au panier — la
   * vignette d'un plat, par exemple.
   */
  origineDuVol?: boolean;
  className?: string;
}) {
  // Première lettre « visible » : on saute un éventuel espace ou guillemet.
  const initiale = [...nom.trim()][0]?.toLocaleUpperCase('fr-SN') ?? '?';

  return (
    <div
      aria-hidden="true"
      {...(origineDuVol ? { [ATTRIBUT_ORIGINE_VOL]: cle } : null)}
      className={cn(
        'relative isolate flex aspect-square items-center justify-center overflow-hidden rounded-card bg-soft',
        className,
      )}
    >
      {photoUrl ? (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage:
              'url(' +
              JSON.stringify(
                photoUrl.startsWith('/') || photoUrl.startsWith('https://')
                  ? photoUrl
                  : '/' + photoUrl,
              ) +
              ')',
          }}
        />
      ) : (
        <>
          <MotifWax cle={cle} echelle={0.45} dureeSecondes={90} className="text-primary/20" />
          <span className="relative font-display text-4xl font-extrabold text-primary/60">
            {initiale}
          </span>
        </>
      )}
    </div>
  );
}
