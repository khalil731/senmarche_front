import { cn } from '@/lib/utils';

/**
 * Motif wax géométrique en fond, qui dérive lentement et en boucle
 * (design system § 1 et § 5 : « chaque écran doit pouvoir être reconnu comme
 * sénégalais sans lire un seul mot »).
 *
 * Un seul `<pattern>` SVG répété : quelques centaines d'octets, aucun JS,
 * aucune image à télécharger. Le dessin prend la couleur du texte courant
 * (`currentColor`) : la teinte vient donc des classes du conteneur, et par là
 * des tokens de thème (règle n° 6 — jamais de couleur en dur).
 *
 * Purement décoratif, donc `aria-hidden` et non focusable.
 *
 * @param cle identifiant unique dans la page — deux motifs sur un même écran
 *   ne doivent pas partager l'`id` de leur `<pattern>`. Un Server Component
 *   n'a pas accès à `useId()`, l'appelant le nomme donc explicitement.
 */
export function MotifWax({
  cle,
  className,
  echelle = 1,
  dureeSecondes = 60,
}: {
  cle: string;
  className?: string;
  /** Taille du motif. 0,5 = tuiles deux fois plus petites. */
  echelle?: number;
  /** Durée d'une boucle de dérive. Lent = discret (60 s par défaut). */
  dureeSecondes?: number;
}) {
  const id = `motif-wax-${cle}`;
  /* Le dessin fait 80 unités ; c'est `patternTransform` qui le met à l'échelle,
     donc la tuile mesure 80 × échelle à l'écran. La dérive doit en être un
     multiple exact pour que la boucle ne saute pas. */
  const tuile = 80 * echelle;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={cn('pointer-events-none absolute inset-0 size-full', className)}
    >
      <defs>
        <pattern
          id={id}
          width={80}
          height={80}
          patternUnits="userSpaceOnUse"
          patternTransform={echelle === 1 ? undefined : `scale(${echelle})`}
        >
          {/* Losanges emboîtés et pastilles : la trame des pagnes wax. */}
          <path
            d="M40 8 L72 40 L40 72 L8 40 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <path
            d="M40 24 L56 40 L40 56 L24 40 Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="40" cy="40" r="3.5" fill="currentColor" />
          {/* Les quatre coins se rejoignent d'une tuile à l'autre et forment
              une pastille entière : c'est ce qui lie la trame. */}
          <circle cx="0" cy="0" r="4" fill="currentColor" />
          <circle cx="80" cy="0" r="4" fill="currentColor" />
          <circle cx="0" cy="80" r="4" fill="currentColor" />
          <circle cx="80" cy="80" r="4" fill="currentColor" />
        </pattern>
      </defs>

      {/* Le rectangle dépasse largement du cadre : la dérive ne doit jamais
          découvrir le bord du motif. Les pourcentages évitent un `calc()` sur
          un attribut de géométrie SVG, mal pris en charge sur Android ancien. */}
      <g
        className="anim-derive"
        style={{ '--tuile': `${tuile}px`, '--duree': `${dureeSecondes}s` } as React.CSSProperties}
      >
        <rect x="-50%" y="-50%" width="200%" height="200%" fill={`url(#${id})`} />
      </g>
    </svg>
  );
}
