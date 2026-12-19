'use client';

import { useEffect } from 'react';

import { mouvementReduit } from '@/components/motion/mouvement';

/** Éléments animés à l'entrée et à la sortie de l'écran. */
const CIBLES = '[data-reveal], [data-reveal-cascade], [data-accueil] > section:not(.hero-sen)';

/**
 * Révélations au défilement, sur tout le site (19 déc. 2026).
 *
 * Un seul `IntersectionObserver` pour toute la page : un élément qui entre à
 * l'écran reçoit `data-revele="oui"` ; celui qui sort par le haut reçoit
 * `data-revele="haut"` (il s'efface en remontant) ; celui qui repasse sous
 * l'écran perd l'attribut et se prépare à entrer de nouveau. Les transitions
 * sont dans `styles/revelation.css`.
 *
 * Rien n'est caché tant que ce composant n'a pas posé
 * `data-revelation="actif"` sur `<html>`, ce qu'il ne fait pas si l'appareil
 * demande moins de mouvement ou économise ses données. Les blocs arrivés plus
 * tard (frontières de suspension, navigation) sont pris par un
 * `MutationObserver`.
 *
 * On n'écrit rien sur un élément avant que React l'ait hydraté : les blocs
 * streamés s'hydratent après ce composant, et un attribut posé trop tôt
 * produirait une erreur d'hydratation. Un élément n'est donc suivi qu'une fois
 * que React l'a pris en charge (`estHydrate()`), en réessayant au repos du
 * navigateur. Le décalage de la cascade est en CSS (`:nth-child`), sans style
 * posé à la main.
 */
/**
 * Vrai quand React a hydraté ce nœud. React accroche sa fibre au nœud DOM au
 * moment où il le réclame ; avant, le nœud n'est que du HTML streamé.
 */
function estHydrate(el: Element) {
  return Object.keys(el).some((cle) => cle.startsWith('__reactFiber$'));
}

/** Au-delà, on suit l'élément quoi qu'il en soit (environ 10 s). */
const ESSAIS_MAX = 40;

export function Revelation() {
  useEffect(() => {
    if (mouvementReduit() || typeof IntersectionObserver === 'undefined') return;
    const racine = document.documentElement;

    const observateur = new IntersectionObserver(
      (entrees) => {
        for (const entree of entrees) {
          const el = entree.target as HTMLElement;
          if (entree.isIntersecting) el.dataset.revele = 'oui';
          else if (entree.boundingClientRect.top < 0) el.dataset.revele = 'haut';
          else delete el.dataset.revele;
        }
      },
      { rootMargin: '-6% 0px -10% 0px', threshold: 0 },
    );

    const suivis = new WeakSet<Element>();
    const essais = new WeakMap<Element, number>();
    /** Suit les cibles du nœud ; renvoie vrai s'il en reste à hydrater. */
    function suivre(noeud: ParentNode) {
      let reste = false;
      noeud.querySelectorAll<HTMLElement>(CIBLES).forEach((el) => {
        if (suivis.has(el)) return;
        const n = (essais.get(el) ?? 0) + 1;
        if (!estHydrate(el) && n < ESSAIS_MAX) {
          essais.set(el, n);
          reste = true;
          return;
        }
        suivis.add(el);
        observateur.observe(el);
      });
      return reste;
    }

    const enAttente = new Set<ParentNode>();
    let planifie: number | undefined;
    const auRepos =
      typeof window.requestIdleCallback === 'function'
        ? (f: () => void) => window.requestIdleCallback(f, { timeout: 250 })
        : (f: () => void) => window.setTimeout(f, 250);
    const annuler =
      typeof window.cancelIdleCallback === 'function'
        ? (id: number) => window.cancelIdleCallback(id)
        : (id: number) => window.clearTimeout(id);

    function planifier(noeud: ParentNode) {
      enAttente.add(noeud);
      if (planifie !== undefined) return;
      planifie = auRepos(() => {
        planifie = undefined;
        const lot = [...enAttente];
        enAttente.clear();
        racine.dataset.revelation = 'actif';
        for (const n of lot) {
          if (n !== document && !(n as Node).isConnected) continue;
          if (suivre(n)) window.setTimeout(() => planifier(n), 200);
        }
      });
    }

    planifier(document);

    const mutations = new MutationObserver((liste) => {
      for (const m of liste)
        m.addedNodes.forEach((n) => {
          if (n instanceof HTMLElement) planifier(n.parentElement ?? document);
        });
    });
    mutations.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (planifie !== undefined) annuler(planifie);
      observateur.disconnect();
      mutations.disconnect();
      delete racine.dataset.revelation;
    };
  }, []);

  return null;
}
