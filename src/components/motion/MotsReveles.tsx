/**
 * Titre dont les mots montent d'un masque, l'un après l'autre, quand sa
 * section entre à l'écran (`styles/revelation.css`, `<Revelation />`).
 *
 * Le texte entier reste lisible d'un tenant par les lecteurs d'écran ; sans
 * mouvement autorisé, les mots sont simplement à leur place.
 */
export function MotsReveles({ texte }: { texte: string }) {
  return (
    <>
      <span className="sr-only">{texte}</span>
      <span aria-hidden="true" className="mots-reveles">
        {texte.split(' ').map((mot, i) => (
          <span key={`${i}-${mot}`}>
            <span className="mot-revele" style={{ '--i': i } as React.CSSProperties}>
              <span>{mot}</span>
            </span>{' '}
          </span>
        ))}
      </span>
    </>
  );
}
