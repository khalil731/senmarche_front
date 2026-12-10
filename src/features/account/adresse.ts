/**
 * Adresse de livraison — schéma partagé client / serveur (règle n° 11).
 *
 * Le formulaire de `/compte` et la Server Action `enregistrerAdresse` valident
 * exactement les mêmes règles : le navigateur affiche les erreurs tout de
 * suite, le serveur refait le travail sans jamais faire confiance au client.
 */

import { z } from 'zod';

/**
 * Cadre géographique du Sénégal, en degrés : `[[ouest, sud], [est, nord]]`.
 *
 * Sert à la fois de garde-fou au schéma (une épingle posée au large de Dakar
 * ou au Mali n'est pas une adresse livrable) et de `maxBounds` à la carte,
 * pour que les deux limites ne puissent pas se désynchroniser.
 */
export const bornesSenegal = [
  [-17.8, 12.0],
  [-11.2, 17.6],
] as const satisfies [[number, number], [number, number]];

/** Centre de repli quand l'adresse n'a pas encore d'épingle : Dakar. */
export const centreSenegal = [-17.45, 14.69] as const satisfies [number, number];

const [[ouest, sud], [est, nord]] = bornesSenegal;

export const latitudeSenegal = z.number().min(sud).max(nord);
export const longitudeSenegal = z.number().min(ouest).max(est);

/**
 * Identifiant d'une zone de livraison.
 *
 * `DeliveryZone.id` est le *slug* semé depuis `data/regions-senegal.json`
 * (`id: zone.slug` dans `prisma/seed.ts`) : `dakar-plateau`, `almadies`… et
 * jamais un cuid. Exiger ici un cuid rendait la liste déroulante des zones
 * impossible à valider — toute zone choisie était refusée des deux côtés, et
 * seul « je ne connais pas ma zone » passait.
 *
 * Ce format ne fait que repousser les valeurs manifestement fausses : la
 * vérification qui compte reste celle de `enregistrerAdresse`, qui relit la
 * zone en base (elle existe, appartient à la région choisie, est encore active).
 */
export const zoneLivraisonId = z
  .string()
  .max(60)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const adresseSchema = z
  .object({
    /** Absent pour une création, présent pour une modification. */
    id: z.cuid().optional(),
    label: z.string().trim().min(2).max(40),
    regionId: z.string().regex(/^SN-[A-Z]{2}$/),
    zoneId: zoneLivraisonId.nullable(),
    district: z.string().trim().min(2).max(100),
    landmark: z.string().trim().max(200).nullable(),
    lat: latitudeSenegal.nullable(),
    lng: longitudeSenegal.nullable(),
    isDefault: z.boolean(),
  })
  // Une latitude sans longitude ne désigne rien : les deux, ou aucune.
  .refine((donnees) => (donnees.lat === null) === (donnees.lng === null), {
    path: ['lat'],
  });

export type AdresseSaisie = z.infer<typeof adresseSchema>;

/** Champs du formulaire susceptibles de porter un message d'erreur. */
export type ChampAdresse =
  'label' | 'regionId' | 'zoneId' | 'district' | 'landmark' | 'lat' | 'lng';

/**
 * Premier message par champ, pour l'affichage sous chaque libellé.
 *
 * On ne renvoie pas les messages de Zod : ils sont en anglais et ne doivent
 * pas apparaître à l'écran (règle n° 5). Seule la liste des champs fautifs
 * nous intéresse, le texte vient de `src/messages/*.json`.
 */
export function champsEnErreur(resultat: z.ZodError<AdresseSaisie>): Set<ChampAdresse> {
  const champs = new Set<ChampAdresse>();
  for (const probleme of resultat.issues) {
    const champ = probleme.path[0];
    if (typeof champ === 'string') champs.add(champ as ChampAdresse);
  }
  return champs;
}
