'use client';

import { useCallback, useId, useState } from 'react';
import { MapPin, MapPinPlus, Plus } from 'lucide-react';

import { useRouter } from '@/i18n/navigation';

import { useTranslations } from 'next-intl';

import { notifier } from '@/components/layout/annonces';

import { CarteAdresse } from '@/components/map/CarteAdresse';
import {
  adresseSchema,
  bornesSenegal,
  champsEnErreur,
  type ChampAdresse,
} from '@/features/account/adresse';
import {
  definirAdresseParDefaut,
  enregistrerAdresse,
  supprimerAdresse,
} from '@/features/account/address-actions';

type Disponibilite = 'AVAILABLE' | 'SOON' | 'LATER';
type Zone = { id: string; name: string; fee: number };
type Region = { id: string; name: string; availability: Disponibilite; zones: Zone[] };
type Adresse = {
  id: string;
  label: string;
  regionId: string;
  regionName: string;
  zoneId: string | null;
  zoneName: string | null;
  district: string;
  landmark: string | null;
  lat: number | null;
  lng: number | null;
  isDefault: boolean;
  hasOrders: boolean;
};
type Brouillon = {
  id?: string;
  label: string;
  regionId: string;
  zoneId: string;
  district: string;
  landmark: string;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
};

const [[ouest, sud], [est, nord]] = bornesSenegal;

const nouvelleAdresse = (regionId: string): Brouillon => ({
  label: '',
  regionId,
  zoneId: '',
  district: '',
  landmark: '',
  latitude: null,
  longitude: null,
  isDefault: false,
});

/** Le brouillon du formulaire, rendu tel que l'attend le schéma partagé. */
const versSaisie = (brouillon: Brouillon) => ({
  id: brouillon.id,
  label: brouillon.label,
  regionId: brouillon.regionId,
  zoneId: brouillon.zoneId || null,
  district: brouillon.district,
  landmark: brouillon.landmark || null,
  lat: brouillon.latitude,
  lng: brouillon.longitude,
  isDefault: brouillon.isDefault,
});

const SANS_ERREUR: ReadonlySet<ChampAdresse> = new Set();

/**
 * Coordonnée arrondie à 5 décimales, soit environ un mètre au Sénégal.
 *
 * La carte et le GPS rendent des flottants bruts (`14.689999999999813`) :
 * affichés tels quels dans les champs latitude / longitude, ils donnent une
 * précision que personne n'a et que personne ne sait relire. On arrondit à
 * l'entrée, jamais pendant la frappe — sinon le champ corrigerait la saisie
 * sous les doigts.
 */
const arrondirCoordonnee = (valeur: number) => Math.round(valeur * 1e5) / 1e5;

export function GestionAdresses({
  adresses,
  regions,
  regionInitiale,
}: {
  adresses: Adresse[];
  regions: Region[];
  regionInitiale: string;
}) {
  const t = useTranslations('adresses');
  const router = useRouter();
  const idChamp = useId();
  const [brouillon, setBrouillon] = useState<Brouillon | null>(null);
  const [gps, setGps] = useState<'idle' | 'loading' | 'error'>('idle');
  const [invalides, setInvalides] = useState<ReadonlySet<ChampAdresse>>(SANS_ERREUR);
  const [erreur, setErreur] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const regionChoisie = regions.find((region) => region.id === brouillon?.regionId);

  /** `aria-describedby` et `aria-invalid` d'un champ, selon ce que Zod a refusé. */
  const etatChamp = (champ: ChampAdresse) =>
    invalides.has(champ)
      ? { 'aria-invalid': true as const, 'aria-describedby': `${idChamp}-${champ}` }
      : {};

  const messageErreur = (champ: ChampAdresse) =>
    invalides.has(champ) ? (
      <span id={`${idChamp}-${champ}`} className="mt-1 block text-sm font-semibold text-piment">
        {t(`erreurs.${champ}`)}
      </span>
    ) : null;

  function modifier(adresse?: Adresse) {
    setErreur(false);
    setInvalides(SANS_ERREUR);
    setGps('idle');
    setBrouillon(
      adresse
        ? {
            id: adresse.id,
            label: adresse.label,
            regionId: adresse.regionId,
            zoneId: adresse.zoneId ?? '',
            district: adresse.district,
            landmark: adresse.landmark ?? '',
            latitude: adresse.lat,
            longitude: adresse.lng,
            isDefault: adresse.isDefault,
          }
        : nouvelleAdresse(regionInitiale),
    );
  }

  const actualiserCoordonnees = useCallback((latitude: number, longitude: number) => {
    setBrouillon((courant) =>
      courant
        ? {
            ...courant,
            latitude: arrondirCoordonnee(latitude),
            longitude: arrondirCoordonnee(longitude),
          }
        : courant,
    );
  }, []);

  function utiliserPositionActuelle() {
    if (!navigator.geolocation) {
      setGps('error');
      return;
    }
    setGps('loading');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBrouillon((courant) =>
          courant
            ? {
                ...courant,
                latitude: arrondirCoordonnee(coords.latitude),
                longitude: arrondirCoordonnee(coords.longitude),
              }
            : courant,
        );
        setGps('idle');
      },
      () => setGps('error'),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    );
  }

  async function enregistrer(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!brouillon) return;
    setErreur(false);

    // Même schéma que la Server Action (règle n° 11) : le navigateur montre
    // l'erreur tout de suite, le serveur la revérifiera de toute façon.
    const verifie = adresseSchema.safeParse(versSaisie(brouillon));
    if (!verifie.success) {
      setInvalides(champsEnErreur(verifie.error));
      return;
    }
    setInvalides(SANS_ERREUR);

    setEnCours(true);
    try {
      const resultat = await enregistrerAdresse(verifie.data);
      if (!resultat.success) {
        setErreur(true);
        return;
      }
      setBrouillon(null);
      notifier({ texte: t('enregistree') });
      // Arrivée depuis le panier sans adresse : on y retourne directement.
      if (new URLSearchParams(window.location.search).get('suite') === 'panier') {
        router.push('/panier');
        return;
      }
      router.refresh();
    } catch {
      setErreur(true);
    } finally {
      setEnCours(false);
    }
  }

  async function actionAdresse(action: () => Promise<{ success: boolean }>) {
    if (!(await action()).success) setErreur(true);
    else router.refresh();
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="titreSection">
            <MapPin aria-hidden />
            {t('titre')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{t('intro')}</p>
        </div>
        {!brouillon ? (
          <button
            type="button"
            onClick={() => modifier()}
            className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Plus size={18} aria-hidden />
            {t('ajouter')}
          </button>
        ) : null}
      </header>

      {erreur ? (
        <p role="alert" className="rounded-card bg-soft p-3 text-sm font-semibold text-piment">
          {t('erreur')}
        </p>
      ) : null}

      {brouillon ? (
        <form
          onSubmit={enregistrer}
          noValidate
          className="space-y-4 rounded-card border border-border bg-background p-4 sm:p-6"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-xl font-bold">
              {brouillon.id ? t('modifier') : t('nouvelle')}
            </h3>
            <button
              type="button"
              onClick={() => setBrouillon(null)}
              className="touch-48 rounded-pill px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
            >
              {t('annuler')}
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">{t('libelle')}</span>
              <input
                required
                minLength={2}
                maxLength={40}
                value={brouillon.label}
                onChange={(event) => setBrouillon({ ...brouillon, label: event.target.value })}
                placeholder={t('libelleExemple')}
                className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
                {...etatChamp('label')}
              />
              {messageErreur('label')}
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">{t('region')}</span>
              <select
                required
                value={brouillon.regionId}
                onChange={(event) =>
                  setBrouillon({ ...brouillon, regionId: event.target.value, zoneId: '' })
                }
                className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
                {...etatChamp('regionId')}
              >
                {regions.map((region) => (
                  // Bêta à Dakar : une région pas encore livrée reste visible
                  // (on sait qu'elle arrive) mais ne peut pas être choisie,
                  // sinon le client ne découvrirait le refus qu'au paiement.
                  <option
                    key={region.id}
                    value={region.id}
                    disabled={region.availability !== 'AVAILABLE' && region.id !== brouillon.regionId}
                  >
                    {region.availability === 'AVAILABLE'
                      ? region.name
                      : t('regionBientot', { nom: region.name })}
                  </option>
                ))}
              </select>
              {messageErreur('regionId')}
              {regionChoisie ? (
                <span aria-live="polite" className="mt-1 block text-sm text-muted-foreground">
                  {t(`livraison.${regionChoisie.availability}`)}
                </span>
              ) : null}
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">{t('quartier')}</span>
              <input
                required
                minLength={2}
                maxLength={100}
                value={brouillon.district}
                onChange={(event) => setBrouillon({ ...brouillon, district: event.target.value })}
                placeholder={t('quartierExemple')}
                className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
                {...etatChamp('district')}
              />
              {messageErreur('district')}
            </label>
            {regionChoisie?.zones.length ? (
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">{t('zone')}</span>
                <select
                  value={brouillon.zoneId}
                  onChange={(event) => setBrouillon({ ...brouillon, zoneId: event.target.value })}
                  className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
                  {...etatChamp('zoneId')}
                >
                  <option value="">{t('zoneAucune')}</option>
                  {regionChoisie.zones.map((zone) => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name} · {zone.fee.toLocaleString('fr-FR')} FCFA
                    </option>
                  ))}
                </select>
                {messageErreur('zoneId')}
              </label>
            ) : null}
          </div>

          <label className="block">
            <span className="mb-1 block text-sm font-semibold">{t('repere')}</span>
            <textarea
              maxLength={200}
              value={brouillon.landmark}
              onChange={(event) => setBrouillon({ ...brouillon, landmark: event.target.value })}
              placeholder={t('repereExemple')}
              rows={2}
              className="w-full rounded-card border border-border bg-background px-4 py-3 focus-visible:outline-2 focus-visible:outline-primary"
              {...etatChamp('landmark')}
            />
            {messageErreur('landmark')}
          </label>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-semibold">{t('position')}</h4>
                <p className="text-sm text-muted-foreground">{t('aideCarte')}</p>
              </div>
              <button
                type="button"
                onClick={utiliserPositionActuelle}
                disabled={gps === 'loading'}
                className="touch-48 rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
              >
                {gps === 'loading' ? t('gpsChargement') : t('gps')}
              </button>
            </div>
            {gps === 'error' ? (
              <p role="alert" className="mb-2 text-sm text-piment">
                {t('gpsErreur')}
              </p>
            ) : null}
            <CarteAdresse
              latitude={brouillon.latitude}
              longitude={brouillon.longitude}
              libelleEpingle={t('epingle')}
              onChange={actualiserCoordonnees}
            />
            {/* La carte ne parle pas aux lecteurs d'écran : ce message annonce
                le point retenu, et les deux champs ci-dessous le pilotent. */}
            <p aria-live="polite" className="mt-2 text-sm">
              {brouillon.latitude !== null && brouillon.longitude !== null
                ? t('positionChoisie', {
                    latitude: brouillon.latitude.toFixed(5),
                    longitude: brouillon.longitude.toFixed(5),
                  })
                : t('positionAucune')}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {t('attribution')} ·{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                OpenStreetMap
              </a>
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">{t('latitude')}</span>
                <input
                  type="number"
                  step="any"
                  min={sud}
                  max={nord}
                  value={brouillon.latitude ?? ''}
                  onChange={(event) =>
                    setBrouillon({
                      ...brouillon,
                      latitude: event.target.value === '' ? null : Number(event.target.value),
                    })
                  }
                  className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
                  {...etatChamp('lat')}
                />
                {messageErreur('lat')}
              </label>
              <label className="block">
                <span className="mb-1 block text-sm font-semibold">{t('longitude')}</span>
                <input
                  type="number"
                  step="any"
                  min={ouest}
                  max={est}
                  value={brouillon.longitude ?? ''}
                  onChange={(event) =>
                    setBrouillon({
                      ...brouillon,
                      longitude: event.target.value === '' ? null : Number(event.target.value),
                    })
                  }
                  className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
                  {...etatChamp('lng')}
                />
                {messageErreur('lng')}
              </label>
            </div>
          </div>

          <label className="flex min-h-12 items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={brouillon.isDefault}
              onChange={(event) => setBrouillon({ ...brouillon, isDefault: event.target.checked })}
              className="size-5 accent-primary"
            />
            {t('adresseParDefaut')}
          </label>
          <button
            type="submit"
            disabled={enCours}
            className="touch-48 rounded-pill bg-primary px-6 font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
          >
            {enCours ? t('enregistrement') : t('enregistrer')}
          </button>
        </form>
      ) : null}

      {adresses.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {adresses.map((adresse) => (
            <li key={adresse.id} className="carteCompte p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-bold">
                    {adresse.label}
                    {adresse.isDefault ? (
                      <span className="ml-2 rounded-pill bg-soft px-2 py-1 text-xs">
                        {t('parDefaut')}
                      </span>
                    ) : null}
                  </h3>
                  <p className="mt-1 text-sm">
                    {adresse.district}, {adresse.regionName}
                  </p>
                  {adresse.zoneName ? (
                    <p className="mt-1 text-sm text-muted-foreground">{adresse.zoneName}</p>
                  ) : null}
                  {adresse.landmark ? (
                    <p className="mt-1 text-sm text-muted-foreground">{adresse.landmark}</p>
                  ) : null}
                  {adresse.lat !== null && adresse.lng !== null ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {t('positionChoisie', {
                        latitude: adresse.lat.toFixed(5),
                        longitude: adresse.lng.toFixed(5),
                      })}
                    </p>
                  ) : null}
                </div>
                <span aria-hidden className="pastilleIcone">
                  <MapPin size={20} />
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => modifier(adresse)}
                  disabled={adresse.hasOrders}
                  className="touch-48 rounded-pill border border-border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-50"
                >
                  {t('modifier')}
                </button>
                {!adresse.isDefault ? (
                  <button
                    type="button"
                    onClick={() => void actionAdresse(() => definirAdresseParDefaut(adresse.id))}
                    className="touch-48 rounded-pill border border-border px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {t('definirParDefaut')}
                  </button>
                ) : null}
                <button data-confirmer=""
                  type="button"
                  onClick={() => void actionAdresse(() => supprimerAdresse(adresse.id))}
                  disabled={adresse.hasOrders}
                  className="touch-48 rounded-pill px-3 text-sm font-semibold text-piment focus-visible:outline-2 focus-visible:outline-piment disabled:opacity-50"
                >
                  {t('supprimer')}
                </button>
              </div>
              {adresse.hasOrders ? (
                <p className="mt-2 text-xs text-muted-foreground">{t('adresseLieeCommande')}</p>
              ) : null}
            </li>
          ))}
        </ul>
      ) : !brouillon ? (
        <div className="etatVide">
          <span className="pastilleIcone pastilleIcone--grande" aria-hidden>
            <MapPinPlus size={30} />
          </span>
          <p className="font-display text-lg font-bold">{t('aucune')}</p>
          <p className="max-w-md text-sm text-muted-foreground">{t('aucuneIntro')}</p>
        </div>
      ) : null}
    </section>
  );
}
