'use client';

import { useEffect, useRef, useTransition } from 'react';

import { Link } from '@/i18n/navigation';
import { useRouter } from '@/i18n/navigation';

import { ChevronDown } from 'lucide-react';

import { economieDeDonnees } from '@/components/motion/mouvement';

/**
 * Défilement infini de la grille (tâche 1.3).
 *
 * Le chargement reste un **vrai lien** vers `?page=N+1` : il fonctionne sans
 * JS, se voit au clavier, et le serveur sait rendre la grille entière depuis
 * cette seule URL. Le JS ne fait que suivre ce lien tout seul quand il
 * approche de l'écran.
 *
 * `replace` et non `push` : sinon le bouton « retour » du téléphone ferait
 * remonter la grille page par page au lieu de revenir d'où l'on vient.
 * `scroll: false` pour ne pas être renvoyé en haut à chaque chargement.
 *
 * En mode économie de données, pas de chargement automatique : charger 24
 * produits que personne n'a demandés, c'est du forfait prépayé dépensé pour
 * rien (règle n° 8). Le lien reste là, et un clic suffit.
 */
export function ChargerPlus({
  href,
  libelle,
  libelleEnCours,
}: {
  href: string;
  libelle: string;
  libelleEnCours: string;
}) {
  const router = useRouter();
  const lien = useRef<HTMLAnchorElement>(null);
  const [enCours, demarrer] = useTransition();
  /** Dernière page demandée : l'observateur se déclenche plusieurs fois. */
  const demandee = useRef<string | null>(null);

  useEffect(() => {
    const cible = lien.current;
    if (!cible || economieDeDonnees()) return;

    const observateur = new IntersectionObserver(
      (entrees) => {
        if (!entrees.some((entree) => entree.isIntersecting)) return;
        if (demandee.current === href) return;

        // Personne n'a encore défilé : le lien ne peut être « en vue » que le
        // temps d'une mise en page transitoire — en arrivant depuis une grille
        // filtrée plus courte, par exemple. Charger là, c'est dépenser le
        // forfait de quelqu'un pour des produits qu'il n'a pas demandés
        // (règle n° 8). Il reste le clic.
        if (window.scrollY === 0) return;

        demandee.current = href;
        demarrer(() => router.replace(href, { scroll: false }));
      },
      // Une hauteur d'écran d'avance : la suite est là avant d'arriver au bout.
      { rootMargin: '100% 0px' },
    );

    observateur.observe(cible);
    return () => observateur.disconnect();
  }, [href, router]);

  return (
    <div className="mt-8 flex justify-center">
      <Link
        ref={lien}
        href={href}
        replace
        scroll={false}
        // Inutile de précharger : dès que le lien approche, on le suit. Et en
        // économie de données, on ne veut justement rien charger d'avance.
        prefetch={false}
        aria-busy={enCours}
        className="touch-48 inline-flex items-center gap-2 rounded-pill border border-border bg-background px-6 font-semibold transition-colors duration-(--dur-micro) hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ChevronDown
          aria-hidden
          className={enCours ? 'size-5 motion-safe:animate-pulse' : 'size-5'}
        />
        {enCours ? libelleEnCours : libelle}
      </Link>
    </div>
  );
}
