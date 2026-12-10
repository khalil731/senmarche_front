'use client';

import { Link } from '@/i18n/navigation';

import { Eraser } from 'lucide-react';

/**
 * « Tout effacer » — un vrai lien vers la grille sans filtre, pour que ça
 * marche aussi sans JS.
 *
 * Le clic vide en plus les champs du formulaire qui l'entoure. Sans ça, après
 * une navigation côté client, un prix déjà tapé resterait affiché alors qu'il
 * ne filtre plus rien : React ne réécrit pas la valeur d'un champ auquel
 * l'utilisateur a touché. Mieux vaut vider à la main que remonter tout le
 * formulaire, ce qui ferait perdre le focus à chaque filtre appliqué.
 *
 * Le tri n'est pas touché, ni ici ni dans le lien : il ne cache aucun produit,
 * et quelqu'un qui compare les prix du moins cher au plus cher veut garder son
 * classement en enlevant ses filtres.
 */
export function LienEffacer({ href, libelle }: { href: string; libelle: string }) {
  function vider(evenement: React.MouseEvent<HTMLAnchorElement>) {
    const formulaire = evenement.currentTarget.closest('form');
    if (!formulaire) return;

    for (const champ of formulaire.elements) {
      if (!(champ instanceof HTMLInputElement)) continue;
      if (champ.type === 'checkbox') champ.checked = false;
      else if (champ.type !== 'submit') champ.value = '';
    }
  }

  return (
    <Link
      href={href}
      onClick={vider}
      className="touch-48 inline-flex items-center gap-2 rounded-pill px-3 text-sm font-semibold text-primary transition-colors duration-(--dur-micro) hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <Eraser aria-hidden className="size-4" />
      {libelle}
    </Link>
  );
}
