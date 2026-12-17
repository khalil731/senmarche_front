'use client';

import { useRef, useState } from 'react';

import { Camera, ImagePlus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { televerserImage, type OptionsEnvoi } from '@/features/media/televerser';

/**
 * Champ « photos », partagé par le dashboard et par le client (3.4, 3.5, 3.21).
 *
 * Deux entrées volontairement distinctes : **prendre une photo** ouvre
 * l'appareil du téléphone, **choisir une photo** ouvre la galerie ou
 * l'ordinateur. Un seul bouton `capture` aurait privé la commanditaire de ses
 * photos déjà prises — et, pour une réclamation, c'est l'inverse qui compte :
 * la personne vient d'ouvrir son sac, elle photographie sur-le-champ.
 *
 * Deux variantes, parce que les deux usages ne demandent pas la même chose :
 *
 *  - `catalogue` : la première image est la vignette, d'où le bouton « mettre
 *    en premier » plutôt qu'un glisser-déposer, impraticable au doigt ;
 *  - `reclamation` : l'ordre n'a aucun sens, et ces boutons en plus sur un
 *    téléphone, dans une fenêtre de trente minutes, ne seraient que du bruit.
 */
export function ChampsPhotos({
  valeurs,
  onChange,
  max,
  variante = 'catalogue',
  envoi,
}: {
  valeurs: string[];
  onChange: (urls: string[]) => void;
  max: number;
  variante?: 'catalogue' | 'reclamation';
  /** Contexte transmis à la route d'envoi (une réclamation porte sa commande). */
  envoi?: OptionsEnvoi;
}) {
  const t = useTranslations('photos');
  const catalogue = variante === 'catalogue';
  const galerie = useRef<HTMLInputElement>(null);
  const appareil = useRef<HTMLInputElement>(null);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  async function ajouter(fichiers: FileList | null) {
    if (!fichiers?.length) return;
    setEnCours(true);
    setMessage('');
    const ajoutees: string[] = [];
    let echec = '';

    for (const fichier of Array.from(fichiers).slice(0, max - valeurs.length)) {
      const resultat = await televerserImage(fichier, envoi);
      if (resultat.ok) ajoutees.push(resultat.url);
      else echec = resultat.raison;
    }

    if (ajoutees.length) onChange([...valeurs, ...ajoutees].slice(0, max));
    if (echec) {
      const connus = [
        'format',
        'trop-lourde',
        'forbidden',
        'invalid',
        'non-connecte',
        'delai',
        'trop-de-photos',
      ];
      setMessage(t(`erreurs.${connus.includes(echec) ? echec : 'erreur'}`));
    } else if (ajoutees.length) {
      setMessage(t('ajoutees', { nombre: ajoutees.length }));
    }
    setEnCours(false);
  }

  const plein = valeurs.length >= max;

  return (
    <div>
      <p className="text-sm font-semibold">{t('titre')}</p>
      <p className="text-xs text-muted-foreground">
        {t(`explication.${variante}`, { max })}
      </p>

      {valeurs.length ? (
        <ul className="mt-3 flex flex-wrap gap-3">
          {valeurs.map((url, index) => (
            <li key={url} className="w-28">
              {/* Volontairement une balise native : l'URL vient d'être créée
                  et n'a pas besoin de l'optimiseur d'images. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={t('apercu', { rang: index + 1 })}
                className="h-28 w-28 rounded-card border border-border object-cover"
              />
              <div className="mt-1 flex flex-wrap gap-1">
                {catalogue && index > 0 ? (
                  <button
                    type="button"
                    onClick={() =>
                      onChange([url, ...valeurs.filter((autre) => autre !== url)])
                    }
                    className="touch-48 inline-flex items-center rounded-pill border border-border px-2 text-xs font-semibold"
                  >
                    {t('mettreEnPremier')}
                  </button>
                ) : null}
                {catalogue && index === 0 ? (
                  <span className="inline-flex items-center px-2 text-xs font-semibold text-primary">
                    {t('vignette')}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => onChange(valeurs.filter((autre) => autre !== url))}
                  className="touch-48 inline-flex items-center gap-1 rounded-pill border border-border px-2 text-xs font-semibold"
                >
                  <Trash2 aria-hidden className="size-3.5" />
                  {t('retirer')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <input
        ref={galerie}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(event) => {
          void ajouter(event.target.files);
          event.target.value = '';
        }}
      />
      <input
        ref={appareil}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(event) => {
          void ajouter(event.target.files);
          event.target.value = '';
        }}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={enCours || plein}
          onClick={() => appareil.current?.click()}
          className="touch-48 inline-flex items-center gap-2 rounded-pill border border-border px-4 text-sm font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Camera aria-hidden className="size-4" />
          {t('prendre')}
        </button>
        <button
          type="button"
          disabled={enCours || plein}
          onClick={() => galerie.current?.click()}
          className="touch-48 inline-flex items-center gap-2 rounded-pill border border-border px-4 text-sm font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ImagePlus aria-hidden className="size-4" />
          {t('choisir')}
        </button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {enCours ? t('envoi') : message}
        </p>
      </div>
    </div>
  );
}
