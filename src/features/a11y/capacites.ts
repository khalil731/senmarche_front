'use client';

import { useSyncExternalStore } from 'react';

import { useValeurClient } from '@/lib/client';

/**
 * Ce que ce navigateur a prouvé qu'il ne savait **pas** faire, pour le bouton 🔊.
 *
 * Deux pannes à retenir, et toutes deux partagées entre les boutons plutôt que
 * locales à chacun : une page de catalogue porte 24 cartes, et cacher le seul
 * bouton sur lequel on vient d'appuyer en laissant les 23 autres faire la même
 * fausse promesse n'aurait aucun sens.
 *
 * Un petit store maison plutôt qu'un contexte React : ces valeurs sont globales
 * au navigateur, ne changent que dans un sens, et doivent être lisibles depuis
 * un gestionnaire d'évènement.
 */
let syntheseCassee = false;

/**
 * Enregistrements qui ont refusé de se jouer, par URL.
 *
 * Mémorisé pour ne pas rejouer le même aller-retour réseau à chaque appui :
 * sur un forfait prépayé à Dakar, un 404 répété se paie.
 */
const audiosCasses = new Set<string>();

const abonnes = new Set<() => void>();

function notifier(): void {
  for (const abonne of abonnes) abonne();
}

function abonner(abonne: () => void): () => void {
  abonnes.add(abonne);
  return () => abonnes.delete(abonne);
}

/** Appelé par le premier bouton dont la synthèse échoue pour de bon. */
export function signalerSyntheseCassee(): void {
  if (syntheseCassee) return;
  syntheseCassee = true;
  notifier();
}

/** Appelé quand un enregistrement s'avère injouable. */
export function signalerAudioCasse(url: string): void {
  if (audiosCasses.has(url)) return;
  audiosCasses.add(url);
  notifier();
}

/** Remet le store à zéro — réservé aux tests. */
export function reinitialiserCapacites(): void {
  syntheseCassee = false;
  audiosCasses.clear();
  abonnes.clear();
}

/** Le navigateur expose-t-il l'API ? Faux sur le serveur, qui ne peut pas savoir. */
const apiPresente = () => 'speechSynthesis' in window;

/**
 * Peut-on encore compter sur la synthèse vocale ?
 *
 * Optimiste au départ : on affiche le bouton dès que l'API existe, parce que
 * `getVoices()` rend très souvent une liste vide au premier appel — les voix
 * sont chargées de façon asynchrone, et s'y fier cacherait le bouton sur des
 * appareils parfaitement capables. Le prix de cet optimisme est au pire un
 * appui sans effet, après quoi le bouton disparaît partout.
 */
export function useSyntheseUtilisable(): boolean {
  const presente = useValeurClient(apiPresente, false);
  const cassee = useSyncExternalStore(
    abonner,
    () => syntheseCassee,
    () => false,
  );
  return presente && !cassee;
}

/**
 * Cet enregistrement a-t-il déjà échoué ?
 *
 * Le hook rend un booléen et non l'ensemble des URL cassées : un booléen se
 * compare par valeur, donc `useSyncExternalStore` ne redéclenche un rendu que
 * lorsque la réponse change vraiment pour *ce* bouton.
 */
export function useAudioCasse(url?: string | null): boolean {
  return useSyncExternalStore(
    abonner,
    () => (url ? audiosCasses.has(url) : false),
    () => false,
  );
}
