/**
 * Préférences de mouvement, côté navigateur.
 *
 * Règle n° 8 de CLAUDE.md : une animation doit se taire si l'utilisateur a
 * demandé moins de mouvement **ou** s'il économise ses données — cas très
 * fréquent sur un forfait prépayé à Dakar. Le CSS couvre déjà les deux cas
 * (`styles/animations.css`) ; ces helpers servent au JS qui doit décider
 * autrement : lancer ou non une transition, attendre ou non sa fin.
 *
 * Toutes ces fonctions lisent le `document` : elles ne sont appelables que
 * depuis un composant client, dans un gestionnaire d'événement ou un effet.
 */

/** Partie de l'API Network Information que l'on utilise, encore non standard. */
type ConnexionReseau = {
  saveData?: boolean;
  addEventListener?: (type: 'change', ecouteur: () => void) => void;
  removeEventListener?: (type: 'change', ecouteur: () => void) => void;
};

export const ATTRIBUT_MOUVEMENT_REDUIT = 'reduced';

export function connexionReseau(): ConnexionReseau | undefined {
  return (navigator as Navigator & { connection?: ConnexionReseau }).connection;
}

/** Le navigateur signale le mode économie de données (Chrome Android, Opera). */
export function economieDeDonnees(): boolean {
  return connexionReseau()?.saveData === true;
}

/** `prefers-reduced-motion: reduce` au niveau du système. */
export function mouvementReduitParPreference(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Vrai dès que l'une des deux raisons de ne pas animer est présente. */
export function mouvementReduit(): boolean {
  return (
    mouvementReduitParPreference() ||
    document.documentElement.dataset.motion === ATTRIBUT_MOUVEMENT_REDUIT ||
    economieDeDonnees()
  );
}

/**
 * Durée d'un token de mouvement, en millisecondes.
 *
 * Le JS qui attend la fin d'une animation doit utiliser la même durée que le
 * CSS : la lire dans la variable évite qu'un `500` en dur se désynchronise de
 * `--dur-trans` le jour où le design system change d'avis.
 */
export function dureeToken(nom: string, parDefaut: number): number {
  const brut = getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
  if (brut.endsWith('ms')) return Number.parseFloat(brut) || parDefaut;
  if (brut.endsWith('s')) return (Number.parseFloat(brut) || parDefaut / 1000) * 1000;
  return parDefaut;
}
