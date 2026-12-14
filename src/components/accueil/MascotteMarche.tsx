/** Mascotte originale : un lièvre de conte sénégalais qui apporte un panier. */
export function MascotteMarche({ libelle, className }: { libelle: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 180 180"
      role="img"
      aria-label={libelle}
      className={`${className ?? 'size-28 sm:size-40'} shrink-0 drop-shadow-xl`}
    >
      <circle cx="90" cy="90" r="84" fill="white" fillOpacity=".16" />
      {/* Oreilles dressées : silhouette originale de lièvre, sans costume emprunté. */}
      <path
        d="M65 73C48 45 54 17 66 13c14-4 20 27 20 55M101 68c1-31 12-58 25-53 12 5 3 37-8 63"
        fill="#9A542F"
        stroke="#713A25"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M66 55c-7-17-5-29 0-30 6-1 10 14 12 29m39 3c4-17 10-28 15-26 5 2 0 16-6 29"
        fill="#E8A69A"
      />
      <ellipse
        cx="91"
        cy="89"
        rx="47"
        ry="42"
        fill="#B96C3B"
        stroke="#713A25"
        strokeWidth="4"
      />
      <ellipse cx="74" cy="85" rx="5" ry="7" fill="#241B18" />
      <ellipse cx="108" cy="85" rx="5" ry="7" fill="#241B18" />
      <ellipse cx="91" cy="101" rx="13" ry="9" fill="#F6D9B9" />
      <path
        d="M87 99q4-7 8 0-4 7-8 0m4 4v5m0 0q-7 5-12 0m12 0q7 5 12 0"
        fill="none"
        stroke="#713A25"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Petit panier tressé aux couleurs du marché. */}
      <path
        d="M49 123h84l-8 35H58z"
        fill="#E7A825"
        stroke="#713A25"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M68 123q2-23 23-23t23 23" fill="none" stroke="#713A25" strokeWidth="5" />
      <path d="M56 136h70m-66 10h62" stroke="#FFF3D5" strokeWidth="4" strokeLinecap="round" />
      <circle cx="77" cy="119" r="7" fill="#4A8A45" />
      <circle cx="97" cy="116" r="8" fill="#D84A35" />
      <circle cx="112" cy="120" r="7" fill="#F3C640" />
    </svg>
  );
}
