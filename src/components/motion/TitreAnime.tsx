/**
 * Titre qui apparaît lettre par lettre (design system § 5, ligne « Accueil »).
 *
 * Accessibilité : le texte est rendu deux fois. Une version `sr-only` d'un seul
 * tenant, lue normalement par un lecteur d'écran, et la version découpée en
 * lettres, `aria-hidden` — une suite de `<span>` d'une lettre chacun peut être
 * épelée par certains lecteurs, ce qui serait insupportable.
 *
 * Sans mouvement autorisé, les lettres s'affichent simplement d'un coup : la
 * cascade est ajoutée par `styles/animations.css`, jamais retirée après coup.
 */
export function TitreAnime({ texte, className }: { texte: string; className?: string }) {
  return (
    <span className={className}>
      <span className="sr-only">{texte}</span>

      <span aria-hidden="true">
        {/* `[...texte]` et non `texte.split('')` : les caractères accentués du
            wolof (ñ, ë, à) ne doivent pas être coupés en deux. */}
        {[...texte].map((lettre, rang) => (
          <span
            key={`${rang}-${lettre}`}
            className="anim-lettre inline-block"
            style={{ '--rang': rang } as React.CSSProperties}
          >
            {/* Un `inline-block` vide n'a aucune largeur : les espaces du titre
                deviennent insécables, sinon les mots se collent. */}
            {lettre === ' ' ? '\u00A0' : lettre}
          </span>
        ))}
      </span>
    </span>
  );
}
