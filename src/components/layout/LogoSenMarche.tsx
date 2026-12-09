/**
 * Logo Sen Marché — panier tressé sous un soleil, aux couleurs du thème.
 *
 * Dessiné en SVG inline plutôt qu'en image : il suit `--primary` et
 * `--secondary`, donc il change avec l'univers (vert Marché, rose/bleu/sable
 * Beauté) sans deuxième fichier à charger sur une connexion 3G.
 */
export function LogoSenMarche({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" role="presentation" aria-hidden className={className}>
      {/* Soleil Teranga */}
      <circle cx="24" cy="14" r="7" fill="var(--secondary)" />
      {/* Panier : corps + anse */}
      <path
        d="M6 20h36l-4.2 19.4A4 4 0 0 1 33.9 42H14.1a4 4 0 0 1-3.9-2.6L6 20Z"
        fill="var(--primary)"
      />
      <path
        d="M16 20a8 8 0 0 1 16 0"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Tressage du panier */}
      <path
        d="M11 27h26M13 33h22"
        stroke="var(--primary-foreground)"
        strokeOpacity="0.55"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
