'use client';

import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { useEffect, useRef, useState } from 'react';

import { useTranslations } from 'next-intl';

import { IconeNavigation } from '@/components/layout/IconeNavigation';
import { dureeToken, mouvementReduit } from '@/components/motion/mouvement';
import { navigationPrincipale, type LienNavigation } from '@/features/navigation/liens';

/** Les deux univers de la boutique, pris dans la navigation principale. */
const UNIVERS: readonly LienNavigation[] = navigationPrincipale.filter(
  (lien) => lien.icone === 'marche' || lien.icone === 'beaute',
);

/** Photos de l'éventail de chaque carte (fichiers de `public/produits`). */
const PHOTOS: Record<string, readonly string[]> = {
  marche: ['/produits/tomate.jpg', '/produits/thiof.jpg', '/produits/mangue.jpg'],
  beaute: ['/produits/foulard.jpg', '/produits/creoles.jpg', '/produits/bracelet.jpg'],
};

/**
 * Sélecteur d'univers avec transition de couleur plein écran (tâche 1.2).
 *
 * Un cercle de la couleur de l'univers choisi s'étend depuis la carte cliquée
 * avant la navigation (design system § 5). Deux détails qui comptent :
 *
 * - ce sont de vrais `<Link>`. Sans JS, avec un clic du milieu ou un
 *   Ctrl+clic, la navigation marche quand même — l'animation est un bonus,
 *   pas le mécanisme.
 * - le cercle est animé par une *animation* CSS, pas une transition : elle
 *   démarre seule à l'insertion de l'élément, sans dépendre d'une deuxième
 *   frame ni d'un `requestAnimationFrame`. La navigation est déclenchée par un
 *   `setTimeout` calé sur `--dur-trans`, donc elle a lieu même si l'animation
 *   n'est pas jouée par le navigateur.
 *
 * Mouvement réduit ou économie de données : on navigue tout de suite, sans
 * cercle (règle n° 8).
 */
export function SelecteurUnivers() {
  const t = useTranslations('accueil');
  const router = useRouter();
  const chemin = usePathname();
  const [cheminPrecedent, setCheminPrecedent] = useState(chemin);
  const minuterie = useRef<number | null>(null);
  const [transition, setTransition] = useState<{
    univers: string;
    x: number;
    y: number;
  } | null>(null);

  // Le routeur peut restaurer la page d'accueil depuis son cache avec son état
  // React précédent. Retirer le cercle dès que l'URL change évite qu'il couvre
  // ensuite le logo et le contenu lors du retour à l'accueil.
  if (cheminPrecedent !== chemin) {
    setCheminPrecedent(chemin);
    setTransition(null);
  }

  useEffect(() => {
    if (minuterie.current !== null) window.clearTimeout(minuterie.current);
    minuterie.current = null;
    return () => {
      if (minuterie.current !== null) window.clearTimeout(minuterie.current);
    };
  }, [chemin]);

  function choisir(evenement: React.MouseEvent<HTMLAnchorElement>, lien: LienNavigation) {
    // Ouverture dans un nouvel onglet, clic du milieu : c'est l'affaire du
    // navigateur, on ne s'en mêle pas.
    if (evenement.metaKey || evenement.ctrlKey || evenement.shiftKey || evenement.button !== 0) {
      return;
    }

    evenement.preventDefault();
    if (minuterie.current !== null) window.clearTimeout(minuterie.current);

    // L'en-tête, la barre basse et le fond prennent la couleur du nouvel
    // univers pendant que le cercle s'étend ; <UniversSelonRoute /> confirmera
    // ensuite d'après l'URL.
    document.documentElement.setAttribute('data-universe', lien.univers);

    if (mouvementReduit()) {
      router.push(lien.href);
      return;
    }

    const cadre = evenement.currentTarget.getBoundingClientRect();
    setTransition({
      univers: lien.univers,
      x: cadre.left + cadre.width / 2,
      y: cadre.top + cadre.height / 2,
    });

    minuterie.current = window.setTimeout(() => {
      setTransition(null);
      router.push(lien.href);
      minuterie.current = null;
    }, dureeToken('--dur-trans', 500));
  }

  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2">
        {UNIVERS.map((lien, rang) => (
          <li
            key={lien.href}
            className="anim-apparition"
            style={{ '--rang': rang } as React.CSSProperties}
          >
            <Link
              href={lien.href}
              onClick={(evenement) => choisir(evenement, lien)}
              /* L'attribut suffit à recolorer la carte : les tokens ciblent
                 l'attribut, pas seulement <html> (règle n° 6). */
              data-universe={lien.univers}
              data-gender="x"
              className="group shadow-theme relative isolate flex h-full min-h-32 items-center gap-4 overflow-hidden rounded-card p-5 text-left text-white transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:hover:-translate-y-1 sm:min-h-40 sm:p-6"
              style={{ background: 'var(--hero-gradient)' }}
            >
              <span className="flex size-14 shrink-0 items-center justify-center rounded-pill bg-white/20 ring-1 ring-white/30 backdrop-blur">
                <IconeNavigation nom={lien.icone} className="size-7" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block font-display text-xl font-extrabold sm:text-2xl">
                  {t(`univers.${lien.univers}.titre`)}
                </span>
                <span className="mt-0.5 block text-sm opacity-95">
                  {t(`univers.${lien.univers}.texte`)}
                </span>
              </span>

              {/* Trois photos en éventail : décoratives, elles s'écartent au survol. */}
              <span aria-hidden="true" className="relative hidden h-24 w-28 shrink-0 min-[460px]:block sm:h-28 sm:w-36">
                {PHOTOS[lien.univers].map((photo, i) => (
                  <span
                    key={photo}
                    className="absolute top-1/2 size-16 overflow-hidden rounded-2xl bg-white shadow-lg ring-2 ring-white transition-transform duration-500 ease-(--ease-out) sm:size-20"
                    style={{
                      left: `${i * 22}%`,
                      transform: `translateY(-50%) rotate(${(i - 1) * 10}deg)`,
                      zIndex: i === 1 ? 2 : 1,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                  </span>
                ))}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {transition ? (
        <div
          aria-hidden="true"
          data-universe={transition.univers}
          data-gender="x"
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
          style={
            {
              '--origine-x': `${transition.x}px`,
              '--origine-y': `${transition.y}px`,
            } as React.CSSProperties
          }
        >
          <span className="cercle-univers" />
        </div>
      ) : null}
    </>
  );
}
