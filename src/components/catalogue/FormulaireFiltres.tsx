'use client';

import { useEffect, useRef, useTransition } from 'react';

import { usePathname, useRouter } from '@/i18n/navigation';

import { lireFiltres, versUrl } from '@/features/catalog/filtres';

/**
 * Enveloppe JS de la barre de filtres — les champs, eux, restent rendus côté
 * serveur (règle n° 10).
 *
 * C'est d'abord un `<form method="get">` : sans une ligne de JS, le navigateur
 * sérialise les champs dans l'URL et recharge la grille filtrée. Le JS ne fait
 * que deux choses en plus, et aucune n'est indispensable :
 *
 * 1. naviguer côté client, donc sans recharger toute la page (sur une
 *    connexion lente à Dakar, c'est la différence entre « instantané » et
 *    « on attend » ) ;
 * 2. appliquer tri et cases à cocher dès qu'on y touche, sans valider.
 *
 * Les champs prix, eux, attendent la validation : naviguer à chaque frappe
 * ferait une requête par chiffre tapé.
 *
 * L'URL est reconstruite via le schéma Zod partagé (règle n° 11) : la grille
 * lira exactement ce que ce formulaire a écrit, et `versUrl` omet les valeurs
 * par défaut pour garder un lien partageable.
 */
export function FormulaireFiltres({
  libelleRegion,
  children,
}: {
  /** Nom de la région pour les lecteurs d'écran (« Filtrer et trier »). */
  libelleRegion: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const chemin = usePathname();
  const formulaire = useRef<HTMLFormElement>(null);
  const [enCours, demarrer] = useTransition();

  // Tablette et plus : le volet « Prix et filtres » est toujours ouvert.
  useEffect(() => {
    const volet = formulaire.current?.querySelector<HTMLDetailsElement>('[data-filtres-plus]');
    if (volet && window.matchMedia('(min-width: 768px)').matches) volet.open = true;
  }, []);

  function soumettre(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();

    const donnees = new FormData(evenement.currentTarget);
    const brut: Record<string, string> = {};
    for (const [cle, valeur] of donnees.entries()) {
      if (typeof valeur === 'string') brut[cle] = valeur;
    }

    // `page` n'est pas un champ du formulaire : changer de filtre ramène donc
    // naturellement à la première page. C'est le comportement attendu — la
    // page 4 d'une autre grille ne veut rien dire.
    const filtres = lireFiltres(brut);

    // `push` et non `replace` : revenir en arrière doit défaire le filtre.
    demarrer(() => router.push(versUrl(chemin, filtres)));
  }

  /**
   * Un menu déroulant ou une case à cocher n'a qu'une valeur à la fois :
   * l'événement `change` signifie « j'ai choisi », on peut appliquer. Un champ
   * texte, non : il émettrait à chaque perte de focus, même sans modification.
   */
  function auChangement(evenement: React.ChangeEvent<HTMLFormElement>) {
    const champ = evenement.target;
    const immediat =
      champ instanceof HTMLSelectElement ||
      (champ instanceof HTMLInputElement && champ.type === 'checkbox');

    if (immediat) formulaire.current?.requestSubmit();
  }

  return (
    <form
      ref={formulaire}
      method="get"
      onSubmit={soumettre}
      onChange={auChangement}
      aria-label={libelleRegion}
      aria-busy={enCours}
      className="mt-5 flex flex-wrap items-end gap-3 rounded-card border border-border bg-background p-3"
    >
      {children}
    </form>
  );
}
