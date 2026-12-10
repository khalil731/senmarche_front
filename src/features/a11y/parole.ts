/**
 * Choix de la source sonore du bouton 🔊 — logique pure.
 *
 * Design system § 6 : le bouton « lit un audio wolof pré-enregistré, sinon
 * synthèse vocale française ». L'ordre compte et n'est pas un détail : la
 * personne à qui ce bouton est destiné ne lit pas, et une voix de synthèse qui
 * prononce « thiéboudiène » à la française ne lui apprend rien. L'audio wolof
 * enregistré est la vraie réponse ; la synthèse n'est qu'un filet de sécurité
 * tant que les enregistrements n'existent pas (tâche 4.1).
 */

/** Langue de la synthèse vocale de secours — le wolof n'est pas une voix TTS. */
export const LANGUE_SYNTHESE = 'fr-FR';

/**
 * Erreurs de synthèse qui veulent dire « cet appareil ne parlera pas ».
 *
 * Un Android d'entrée de gamme peut très bien exposer l'API `speechSynthesis`
 * tout en n'ayant aucune voix installée : l'appel échoue alors avec
 * `synthesis-failed`. `'speechSynthesis' in window` ne suffit donc pas à
 * promettre un bouton qui parle — il faut avoir essayé une fois.
 *
 * `interrupted` et `canceled` sont délibérément absents : ce sont *nos* propres
 * `cancel()` quand on arrête une lecture ou qu'on en relance une. Les prendre
 * pour une panne ferait disparaître le bouton au premier appui sur « stop ».
 */
const ERREURS_FATALES: ReadonlySet<string> = new Set([
  'synthesis-failed',
  'synthesis-unavailable',
  'voice-unavailable',
  'language-unavailable',
  'language-not-supported',
  'not-allowed',
]);

export function estErreurSyntheseFatale(erreur: string): boolean {
  return ERREURS_FATALES.has(erreur);
}

export type SourceParole =
  /** Fichier wolof pré-enregistré (`Product.audioWo`, `Dish.audioWo`). */
  | { type: 'audio'; url: string }
  /** Synthèse vocale française sur le texte donné. */
  | { type: 'synthese'; texte: string; langue: string }
  /** Rien à jouer : le bouton ne doit alors pas être affiché. */
  | { type: 'aucune' };

/**
 * Décide quoi jouer pour un nom donné.
 *
 * `syntheseDisponible` est passé en argument plutôt que lu depuis `window` :
 * c'est ce qui rend cette fonction testable, et c'est aussi ce qui permet au
 * composant de ne décider qu'une fois monté côté navigateur (le serveur ne peut
 * pas savoir si le téléphone a une voix installée).
 */
export function choisirSourceParole({
  audioUrl,
  texte,
  syntheseDisponible,
  audioCasse = false,
}: {
  audioUrl?: string | null;
  texte: string;
  syntheseDisponible: boolean;
  /**
   * Cet enregistrement a déjà refusé de se jouer (fichier absent, format
   * illisible, réseau coupé). Le catalogue déclare des chemins audio bien avant
   * que les fichiers n'existent — ils sont enregistrés en tâche 4.1 — donc ce
   * cas est pour l'instant **la règle et non l'exception** : sans ce repli, tous
   * les boutons 🔊 de l'application seraient muets.
   */
  audioCasse?: boolean;
}): SourceParole {
  if (audioUrl && !audioCasse) return { type: 'audio', url: audioUrl };
  // Un nom vide (ou fait d'espaces) n'a rien à faire dans une voix de synthèse :
  // le bouton resterait là à ne rien dire.
  if (syntheseDisponible && texte.trim() !== '') {
    return { type: 'synthese', texte: texte.trim(), langue: LANGUE_SYNTHESE };
  }
  return { type: 'aucune' };
}
