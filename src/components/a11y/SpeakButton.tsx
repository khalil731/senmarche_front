'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { Volume2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  choisirSourceParole,
  estErreurSyntheseFatale,
  type SourceParole,
} from '@/features/a11y/parole';
import {
  signalerAudioCasse,
  signalerSyntheseCassee,
  useAudioCasse,
  useSyntheseUtilisable,
} from '@/features/a11y/capacites';
import { cn } from '@/lib/utils';

/**
 * Bouton 🔊 posé à côté d'un nom de produit, de plat ou d'étape.
 *
 * Règle n° 7 de CLAUDE.md et design system § 6 : c'est le composant
 * `SpeakButton` — nom conservé tel quel malgré le reste du code en français,
 * parce que les deux documents de référence le désignent ainsi.
 *
 * Il joue l'audio wolof pré-enregistré quand il existe, sinon la synthèse
 * vocale française. Trois niveaux de repli, et aucun n'est théorique :
 *
 * 1. l'enregistrement wolof (`audioWo`) ;
 * 2. s'il refuse de se jouer, la synthèse française — c'est **le cas courant
 *    aujourd'hui**, le catalogue déclarant des chemins audio dont les fichiers
 *    ne seront enregistrés qu'en tâche 4.1 ;
 * 3. si l'appareil n'a aucune voix installée, le bouton **disparaît**, ici et
 *    sur toutes les autres cartes. Mieux vaut pas de bouton qu'un bouton muet,
 *    qui ferait douter de toute l'application à la personne qui en a le plus
 *    besoin.
 */
export function SpeakButton({
  texte,
  audioUrl,
  className,
}: {
  /** Ce qui doit être prononcé — le nom tel qu'il est affiché. */
  texte: string;
  /** `Product.audioWo` / `Dish.audioWo` quand l'enregistrement existe. */
  audioUrl?: string | null;
  className?: string;
}) {
  const t = useTranslations('commun');

  /**
   * Côté serveur, on ne peut pas savoir si le téléphone a une voix installée :
   * on suppose que non. Le bouton n'est donc rendu dans le HTML que lorsqu'un
   * audio wolof existe — sinon il apparaît à l'hydratation, sans décalage de
   * balisage puisque `useValeurClient` donne la bonne valeur dès la première
   * passe client.
   */
  const syntheseDisponible = useSyntheseUtilisable();
  const audioCasse = useAudioCasse(audioUrl);
  const source = useMemo(
    () => choisirSourceParole({ audioUrl, texte, syntheseDisponible, audioCasse }),
    [audioUrl, texte, syntheseDisponible, audioCasse],
  );

  const [enLecture, setEnLecture] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Quitter la page (ou juste faire défiler une grille qui démonte la carte) ne
  // doit pas laisser une voix continuer à parler dans le vide.
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (source.type === 'aucune') return null;

  function arreter() {
    audioRef.current?.pause();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setEnLecture(false);
  }

  function jouer(aJouer: SourceParole) {
    if (aJouer.type === 'audio') {
      const audio = (audioRef.current ??= new Audio(aJouer.url));
      audio.currentTime = 0;
      audio.onended = () => setEnLecture(false);
      audio.play().then(
        () => setEnLecture(true),
        () => {
          // Fichier absent, format refusé, réseau coupé : on retient que cet
          // enregistrement ne se joue pas (tous les boutons pointant la même
          // URL en profitent) et on parle quand même, en synthèse. Sans ce
          // repli immédiat, l'appui resterait sans effet.
          audioRef.current = null;
          signalerAudioCasse(aJouer.url);
          const repli = choisirSourceParole({
            audioUrl: aJouer.url,
            texte,
            syntheseDisponible,
            audioCasse: true,
          });
          if (repli.type === 'synthese') jouer(repli);
          else setEnLecture(false);
        },
      );
      return;
    }

    if (aJouer.type === 'synthese') {
      // Sans `cancel()`, deux appuis rapides empilent les énoncés au lieu de
      // relancer : Chrome met le second en file et parle deux fois.
      window.speechSynthesis.cancel();
      const enonce = new SpeechSynthesisUtterance(aJouer.texte);
      enonce.lang = aJouer.langue;
      enonce.onend = () => setEnLecture(false);
      enonce.onerror = (evenement) => {
        setEnLecture(false);
        // Un appareil sans voix installée échoue ici, et échouera toujours :
        // on le signale à tous les autres boutons, qui s'effacent avec celui-ci
        // plutôt que de promettre un son qui ne viendra pas.
        if (estErreurSyntheseFatale(evenement.error)) signalerSyntheseCassee();
      };
      window.speechSynthesis.speak(enonce);
      setEnLecture(true);
    }
  }

  return (
    <button
      type="button"
      // `aria-pressed` plutôt que deux libellés : le lecteur d'écran annonce
      // l'état sans que le nom de l'action change sous le doigt.
      aria-pressed={enLecture}
      aria-label={t('ecouterNom', { nom: texte })}
      onClick={(evenement) => {
        /* La carte produit est un lien étiré : sans ça, écouter le nom
           naviguerait vers la fiche. */
        evenement.preventDefault();
        evenement.stopPropagation();
        if (enLecture) arreter();
        else jouer(source);
      }}
      className={cn(
        'touch-48 relative z-10 flex items-center justify-center rounded-pill text-primary transition-colors duration-(--dur-micro) hover:bg-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
        className,
      )}
    >
      <Volume2
        aria-hidden
        strokeWidth={2.2}
        className={cn('size-5', enLecture && 'anim-pulsation')}
      />
    </button>
  );
}
