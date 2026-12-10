'use client';

import { useMemo, useState } from 'react';

import { useTranslations } from 'next-intl';

import geometries from '@/features/map/geometries.json';

type Disponibilite = 'AVAILABLE' | 'SOON' | 'LATER';
type Region = { id: string; name: string; availability: Disponibilite };
type Forme = (typeof geometries.features)[number];

export function CarteSenegal({
  regions,
  regionId,
  onSelect,
}: {
  regions: Region[];
  regionId: string;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations('bienvenue.carte');
  const [regionZoom, setRegionZoom] = useState<string | null>(null);
  const [departement, setDepartement] = useState<string | null>(null);
  const disponibilites = useMemo(
    () => new Map(regions.map((region) => [region.name, region])),
    [regions],
  );
  const formesRegions = geometries.features.filter((forme) => forme.level === 1);
  const formeZoom = formesRegions.find((forme) => forme.name === regionZoom);
  const departements = geometries.features.filter(
    (forme) => forme.level === 2 && forme.parent === formeZoom?.code,
  );
  const formes = regionZoom ? departements : formesRegions;
  const zone = formeZoom?.bbox.join(' ') ?? geometries.viewBox.join(' ');
  const selection = regions.find((region) => region.id === regionId);

  function entrerDansRegion(forme: Forme) {
    const region = disponibilites.get(forme.name);
    if (!region) return;
    onSelect(region.id);
    setRegionZoom(forme.name);
    setDepartement(null);
  }

  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(12rem,0.7fr)]">
      <div>
        {regionZoom ? (
          <button
            type="button"
            onClick={() => {
              setRegionZoom(null);
              setDepartement(null);
            }}
            className="touch-48 mb-2 rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t('retourCarte')}
          </button>
        ) : null}
        <svg
          viewBox={zone}
          role="group"
          aria-label={regionZoom ? t('carteRegion', { region: regionZoom }) : t('carteSenegal')}
          className="w-full overflow-visible rounded-card bg-soft p-2"
        >
          <title>{regionZoom ? t('carteRegion', { region: regionZoom }) : t('carteSenegal')}</title>
          {formes.map((forme) => {
            const region = regionZoom ? selection : disponibilites.get(forme.name);
            const estChoisie = !regionZoom && region?.id === regionId;
            const estDisponible = region?.availability === 'AVAILABLE';
            return (
              <path
                key={forme.code}
                d={forme.d}
                role="button"
                tabIndex={0}
                aria-label={
                  regionZoom
                    ? t('departement', { nom: forme.name })
                    : t('region', {
                        nom: forme.name,
                        statut: t(`statut.${disponibilites.get(forme.name)?.availability ?? 'LATER'}`),
                      })
                }
                aria-pressed={regionZoom ? departement === forme.name : estChoisie}
                onClick={() => {
                  if (regionZoom) setDepartement(forme.name);
                  else entrerDansRegion(forme);
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    if (regionZoom) setDepartement(forme.name);
                    else entrerDansRegion(forme);
                  }
                }}
                className={`cursor-pointer stroke-background stroke-[2.5] transition-colors duration-300 focus-visible:stroke-foreground focus-visible:stroke-[5] ${regionZoom ? 'fill-primary/20 hover:fill-primary/40' : estDisponible ? 'fill-primary/60 hover:fill-primary' : 'fill-muted hover:fill-muted-foreground/40'} ${estChoisie ? 'fill-primary stroke-foreground stroke-[4] motion-safe:animate-pulse' : ''} ${departement === forme.name ? 'fill-primary stroke-foreground stroke-[4]' : ''}`}
              />
            );
          })}
        </svg>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label={t('legende')}>
          <span className="inline-flex items-center gap-1.5"><i className="size-3 rounded-sm bg-primary/60" />{t('statut.AVAILABLE')}</span>
          <span className="inline-flex items-center gap-1.5"><i className="size-3 rounded-sm bg-muted" />{t('autresRegions')}</span>
        </div>
      </div>

      <div aria-live="polite" className="rounded-card border border-border p-4">
        {regionZoom ? (
          <>
            <p className="text-sm font-semibold text-muted-foreground">{t('zoomDans', { region: regionZoom })}</p>
            <h2 className="mt-1 text-lg font-bold">{departement ?? t('choisirDepartement')}</h2>
            <ul className="mt-3 max-h-52 space-y-1 overflow-auto text-sm">
              {departements.map((forme) => (
                <li key={forme.code}>
                  <button
                    type="button"
                    onClick={() => setDepartement(forme.name)}
                    aria-pressed={departement === forme.name}
                    className={`touch-48 w-full rounded-lg px-3 text-left focus-visible:outline-2 focus-visible:outline-primary ${departement === forme.name ? 'bg-soft font-semibold' : 'hover:bg-soft'}`}
                  >
                    {forme.name}
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : selection ? (
          <>
            <p className="text-sm font-semibold text-muted-foreground">{t('regionSelectionnee')}</p>
            <h2 className="mt-1 text-xl font-extrabold">{selection.name}</h2>
            <p className="mt-2 text-sm leading-relaxed">{t(`statut.${selection.availability}`)}</p>
            <button
              type="button"
              onClick={() => entrerDansRegion(formesRegions.find((forme) => forme.name === selection.name)!)}
              className="touch-48 mt-4 rounded-pill border border-border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-primary"
            >
              {t('voirDepartements')}
            </button>
          </>
        ) : (
          <>
            <h2 className="text-lg font-bold">{t('choisirRegion')}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('aideCarte')}</p>
          </>
        )}
      </div>
    </div>
  );
}
