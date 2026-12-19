import { FlechesCarrousel } from '@/components/accueil/FlechesCarrousel';

/**
 * Rangée de cartes qui défile horizontalement.
 *
 * Défilement natif avec accrochage CSS (`snap-x`) : pas de librairie, pas de
 * JS pour la mécanique de base. Sur téléphone on glisse au doigt, au clavier la
 * tabulation d'une carte à l'autre fait défiler la piste, et les flèches
 * (tablette et plus) sont un confort en plus, jamais le seul chemin.
 *
 * La piste déborde volontairement des marges du conteneur (`-mx-4` + `px-4`) :
 * sur un écran de 360 px, une carte coupée au bord indique qu'il y en a
 * d'autres à droite.
 */
/**
 * Marges à annuler pour que la piste aille jusqu'au bord. Elles doivent
 * reprendre exactement le rembourrage du conteneur, sinon les cartes ne sont
 * plus alignées avec le titre de la section.
 */
const DEBORDEMENT = {
  /** Dans le conteneur de la page (`px-4 sm:px-6`). */
  page: '-mx-4 px-4 sm:-mx-6 sm:px-6',
  /** Dans un bandeau coloré (`px-5 sm:px-8`), comme la vente flash. */
  bandeau: '-mx-5 px-5 sm:-mx-8 sm:px-8',
} as const;

export function Carrousel({
  id,
  debordement = 'page',
  children,
}: {
  /** Identifiant unique dans la page : les flèches retrouvent la piste par là. */
  id: string;
  debordement?: keyof typeof DEBORDEMENT;
  children: React.ReactNode;
}) {
  const idPiste = `piste-${id}`;

  return (
    <div className="relative">
      <ul
        id={idPiste}
        data-reveal-cascade
        className={`defilement-discret flex snap-x gap-3 overflow-x-auto scroll-smooth pb-2 ${DEBORDEMENT[debordement]}`}
      >
        {children}
      </ul>

      <FlechesCarrousel idPiste={idPiste} />
    </div>
  );
}

/**
 * Un élément de la piste. La largeur vit ici, en un seul endroit :
 * deux cartes et un bout de la troisième sur un téléphone de 360 px
 * (design system § 7), des cartes de taille fixe ensuite.
 */
export function ElementCarrousel({ rang, children }: { rang: number; children: React.ReactNode }) {
  return (
    <li
      className="w-[44%] max-w-[220px] shrink-0 snap-start sm:w-[200px]"
      style={{ '--rang': rang } as React.CSSProperties}
    >
      {children}
    </li>
  );
}
