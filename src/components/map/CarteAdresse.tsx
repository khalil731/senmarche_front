'use client';

import { useEffect, useRef } from 'react';

// La feuille de style de MapLibre s'importe ici, et pas depuis `globals.css` :
// le résolveur CSS de Tailwind/Turbopack ne sait pas suivre le champ `exports`
// de MapLibre, et un `@import 'maplibre-gl/dist/maplibre-gl.css'` y cassait la
// construction de *toutes* les pages. L'importer depuis le seul composant qui
// s'en sert garde en plus ces styles hors du CSS critique du catalogue.
import 'maplibre-gl/dist/maplibre-gl.css';

import type { Map as MapLibreMap, Marker } from 'maplibre-gl';

import { mouvementReduit } from '@/components/motion/mouvement';
import { bornesSenegal, centreSenegal } from '@/features/account/adresse';
import { carte as configCarte } from '@/config/site';

const ZOOM_ADRESSE = 14;
const ZOOM_PAYS = 6;

/**
 * Carte détaillée pour poser l'épingle d'une adresse (tâche 2.4).
 *
 * MapLibre est chargé à la demande (`import()` dans un effet) : la bibliothèque
 * pèse plusieurs centaines de kilo-octets et seule la page `/compte`, formulaire
 * ouvert, en a besoin — hors de question de l'embarquer dans le bundle du
 * catalogue.
 *
 * L'épingle n'est pas focusable : MapLibre ne sait pas la déplacer au clavier,
 * et un bouton qui ne répond pas à Entrée est une fausse promesse. Le chemin
 * clavier, ce sont les champs latitude / longitude du formulaire, qui pilotent
 * cette carte par ses props.
 */
export function CarteAdresse({
  latitude,
  longitude,
  libelleEpingle,
  onChange,
}: {
  latitude: number | null;
  longitude: number | null;
  libelleEpingle: string;
  onChange: (latitude: number, longitude: number) => void;
}) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<MapLibreMap | null>(null);
  const epingle = useRef<Marker | null>(null);
  const changerPosition = useRef(onChange);
  /**
   * Dernière position connue, et la façon d'y poser l'épingle.
   *
   * La carte naît après un `import()` : sans ces deux refs, le code
   * asynchrone travaillerait sur les props capturées au montage, et l'épingle
   * posée entre-temps par le GPS ou les champs serait perdue.
   */
  const position = useRef({ latitude, longitude });
  const poserEpingle = useRef<((lng: number, lat: number) => void) | null>(null);

  useEffect(() => {
    changerPosition.current = onChange;
    position.current = { latitude, longitude };
  }, [onChange, latitude, longitude]);

  useEffect(() => {
    let actif = true;
    let nettoyerEvenement: (() => void) | undefined;

    void import('maplibre-gl').then((maplibre) => {
      if (!actif || !conteneur.current) return;
      // Le worker interne de MapLibre doit être exposé comme un fichier séparé
      // (sinon le bundler ne sait pas lui donner une URL valide à charger).
      maplibre.setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).href);
      // Le chargement de la bibliothèque prend le temps qu'il prend : on ouvre
      // la carte sur la position du moment, pas sur celle d'avant l'attente.
      const { latitude: lat, longitude: lng } = position.current;
      const positionConnue = lat !== null && lng !== null;
      const map = new maplibre.Map({
        container: conteneur.current,
        style: configCarte.styleUrl,
        center: positionConnue ? [lng, lat] : [...centreSenegal],
        zoom: positionConnue ? ZOOM_ADRESSE : ZOOM_PAYS,
        maxBounds: bornesSenegal.map(([lng, lat]) => [lng, lat]) as [
          [number, number],
          [number, number],
        ],
        // Une carte plein écran dans une page qui défile capture le geste de
        // défilement du doigt : MapLibre demande deux doigts pour zoomer.
        cooperativeGestures: true,
      });
      carte.current = map;
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');

      poserEpingle.current = (lng: number, lat: number) => {
        if (!epingle.current) {
          const element = document.createElement('div');
          element.className = 'senmarche-map-pin';
          element.ariaHidden = 'true';
          // MapLibre pilote la `transform` de cet élément : la goutte, elle,
          // vit dans l'enfant, seul endroit où sa rotation survit au rendu.
          element.append(document.createElement('span'));
          epingle.current = new maplibre.Marker({ element, draggable: true, anchor: 'bottom' })
            .setLngLat([lng, lat])
            .addTo(map);
          epingle.current.on('dragend', () => {
            const deplacee = epingle.current?.getLngLat();
            if (deplacee) changerPosition.current(deplacee.lat, deplacee.lng);
          });
        } else {
          epingle.current.setLngLat([lng, lat]);
        }
      };

      const clickCarte = (event: { lngLat: { lat: number; lng: number } }) => {
        poserEpingle.current?.(event.lngLat.lng, event.lngLat.lat);
        changerPosition.current(event.lngLat.lat, event.lngLat.lng);
      };
      map.on('click', clickCarte);
      nettoyerEvenement = () => map.off('click', clickCarte);
      if (positionConnue) poserEpingle.current(lng, lat);
    });

    return () => {
      actif = false;
      nettoyerEvenement?.();
      poserEpingle.current = null;
      epingle.current?.remove();
      epingle.current = null;
      carte.current?.remove();
      carte.current = null;
    };
    // Aucune dépendance : la carte se construit une fois pour toutes. Les
    // déplacements du point sont le travail de l'effet ci-dessous, pas une
    // raison de la reconstruire — d'où la lecture par ref plus haut.
  }, []);

  useEffect(() => {
    if (!carte.current || latitude === null || longitude === null) return;
    const vue = { center: [longitude, latitude] as [number, number], zoom: ZOOM_ADRESSE };
    // Règle n° 8 : pas de vol animé si l'utilisateur a demandé moins de
    // mouvement ou s'il économise ses données — on saute directement au point.
    if (mouvementReduit()) carte.current.jumpTo(vue);
    else carte.current.flyTo({ ...vue, essential: true });
    // Le bouton GPS et les champs latitude / longitude sont des façons de
    // poser la *première* épingle, pas seulement d'en déplacer une existante.
    poserEpingle.current?.(longitude, latitude);
  }, [latitude, longitude]);

  return (
    <div
      ref={conteneur}
      role="group"
      className="senmarche-carte h-72 w-full overflow-hidden rounded-card border border-border bg-soft sm:h-80"
      aria-label={libelleEpingle}
    />
  );
}
