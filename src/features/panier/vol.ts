/**
 * Animation « vol vers le panier » (design system § 5).
 *
 * « La photo du produit vole vers l'icône panier + rebond + compteur qui
 * saute ». L'intérêt n'est pas décoratif : sur un téléphone d'entrée de gamme,
 * rien ne dit qu'un appui a été pris en compte, et l'icône du panier est en
 * haut de l'écran, hors du champ de vision du doigt. Le vol relie le geste à
 * son effet.
 *
 * Règle n° 8 de CLAUDE.md : seuls `transform` et `opacity` sont animés — le
 * clone est positionné une fois en `fixed`, puis plus rien ne touche à sa
 * géométrie. Et rien ne bouge si le mouvement est réduit ou si la personne
 * économise ses données.
 */
import { dureeToken, mouvementReduit } from '@/components/motion/mouvement';

/**
 * Attribut qui marque la cible du vol (l'icône panier de l'en-tête).
 *
 * Un attribut de données et non un `id` : l'en-tête peut très bien exister en
 * double le temps d'une transition de page, et deux `id` identiques rendraient
 * le document invalide. `querySelector` prend alors simplement le premier.
 */
export const ATTRIBUT_CIBLE_PANIER = 'data-cible-panier';

/**
 * Attribut qui marque l'élément à faire voler (l'illustration d'une carte).
 *
 * La carte produit est un composant serveur et le bouton « + » un composant
 * client : on ne peut pas leur faire partager une `ref`, ni passer une fonction
 * de l'un à l'autre (une fonction ne traverse pas la frontière serveur/client).
 * Une clé en toutes lettres dans le DOM, elle, traverse très bien.
 */
export const ATTRIBUT_ORIGINE_VOL = 'data-vol-origine';

/** Retrouve l'élément à faire voler à partir de sa clé de page. */
export function origineDuVol(cle: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[${ATTRIBUT_ORIGINE_VOL}="${CSS.escape(cle)}"]`);
}

/** Classe posée le temps du rebond de l'icône panier. */
const CLASSE_REBOND = 'anim-rebond';

/** Repli si le token CSS est illisible (tests, CSS pas encore chargé). */
const DUREE_VOL_PAR_DEFAUT = 500;

export function ciblePanier(): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[${ATTRIBUT_CIBLE_PANIER}]`);
}

/**
 * Fait « voler » une copie de `origine` jusqu'à l'icône panier.
 *
 * Résout quand l'animation est terminée (ou tout de suite s'il n'y a rien à
 * animer), pour que l'appelant puisse enchaîner sans deviner la durée.
 *
 * Volontairement sans effet sur l'état du panier : l'ajout est fait par le
 * store, indépendamment. Si l'animation échoue ou est désactivée, l'article est
 * quand même au panier — une animation ne doit jamais être sur le chemin
 * critique d'une fonctionnalité.
 */
export async function volerVersPanier(origine: HTMLElement | null): Promise<void> {
  if (!origine) return;

  const cible = ciblePanier();
  if (!cible) return;

  // Le rebond de l'icône est le seul retour visuel qui subsiste quand le
  // mouvement est réduit… et il est lui aussi du mouvement : on sort avant.
  if (mouvementReduit()) return;

  // `Element.animate` manque dans les navigateurs anciens et dans jsdom.
  if (typeof origine.animate !== 'function') return;

  const depart = origine.getBoundingClientRect();
  const arrivee = cible.getBoundingClientRect();
  if (depart.width === 0 || depart.height === 0) return;

  const clone = origine.cloneNode(true) as HTMLElement;
  // Le clone est purement décoratif : invisible pour les lecteurs d'écran, et
  // intraversable au doigt comme à la tabulation (il passe au-dessus du
  // contenu le temps du vol).
  clone.setAttribute('aria-hidden', 'true');
  clone.inert = true;
  clone.style.position = 'fixed';
  clone.style.top = `${depart.top}px`;
  clone.style.left = `${depart.left}px`;
  clone.style.width = `${depart.width}px`;
  clone.style.height = `${depart.height}px`;
  clone.style.margin = '0';
  clone.style.pointerEvents = 'none';
  clone.style.zIndex = '60';
  document.body.append(clone);

  // Déplacement de centre à centre, sinon le clone arrive décalé d'une
  // demi-vignette au-dessus et à gauche de l'icône.
  const dx = arrivee.left + arrivee.width / 2 - (depart.left + depart.width / 2);
  const dy = arrivee.top + arrivee.height / 2 - (depart.top + depart.height / 2);

  const duree = dureeToken('--dur-trans', DUREE_VOL_PAR_DEFAUT);
  const animation = clone.animate(
    [
      { transform: 'translate3d(0, 0, 0) scale(1)', opacity: 1 },
      {
        // Un léger crochet vers le haut à mi-parcours : une trajectoire droite
        // ressemble à un glissement, une courbe ressemble à un lancer.
        transform: `translate3d(${dx * 0.55}px, ${dy * 0.35 - 40}px, 0) scale(0.6)`,
        opacity: 0.9,
        offset: 0.55,
      },
      { transform: `translate3d(${dx}px, ${dy}px, 0) scale(0.1)`, opacity: 0 },
    ],
    {
      duration: duree,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      fill: 'forwards',
    },
  );

  try {
    await animation.finished;
  } catch {
    // `animation.finished` rejette si l'animation est annulée (navigation en
    // cours de vol). Ce n'est pas une erreur : il reste juste à nettoyer.
  } finally {
    clone.remove();
  }

  rebondirPanier(cible);
}

/**
 * Fait rebondir l'icône panier à l'arrivée du vol.
 *
 * La classe est retirée à la fin de l'animation pour pouvoir être reposée au
 * prochain ajout — une classe qui reste ne redéclencherait rien.
 */
export function rebondirPanier(cible: HTMLElement | null = ciblePanier()): void {
  if (!cible || mouvementReduit()) return;

  cible.classList.remove(CLASSE_REBOND);
  // Forcer un recalcul de style : sans ça, retirer puis reposer la classe dans
  // la même frame ne redémarre pas l'animation.
  void cible.offsetWidth;
  cible.classList.add(CLASSE_REBOND);

  cible.addEventListener('animationend', () => cible.classList.remove(CLASSE_REBOND), {
    once: true,
  });
}
