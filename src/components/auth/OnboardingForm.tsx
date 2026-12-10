'use client';

import { useEffect, useState } from 'react';

import { useRouter } from '@/i18n/navigation';

import { ArrowLeft, ArrowRight, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { enregistrerOnboarding } from '@/features/auth/onboarding-action';

type Genre = 'F' | 'M' | 'X';
type Region = { id: string; name: string; availability: 'AVAILABLE' | 'SOON' | 'LATER' };

export function OnboardingForm({
  prenomInitial,
  genreInitial,
  regions,
}: {
  prenomInitial: string;
  genreInitial: Genre;
  regions: Region[];
}) {
  const t = useTranslations('bienvenue');
  const router = useRouter();
  const [etape, setEtape] = useState(0);
  const [prenom, setPrenom] = useState(prenomInitial);
  const [genre, setGenre] = useState<Genre>(genreInitial);
  const [regionId, setRegionId] = useState(regions[0]?.id ?? '');
  const [erreur, setErreur] = useState(false);
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.gender = genre.toLowerCase();
    window.localStorage.setItem('senmarche:genre', genre.toLowerCase());
  }, [genre]);

  function suivant() {
    setErreur(false);
    if (etape === 0 && prenom.trim().length < 2) {
      setErreur(true);
      return;
    }
    if (etape < 2) setEtape(etape + 1);
  }

  async function terminer() {
    setErreur(false);
    setEnCours(true);
    try {
      const resultat = await enregistrerOnboarding({
        firstName: prenom,
        gender: genre,
        regionId,
      });
      if (!resultat.success) {
        setErreur(true);
        return;
      }
      router.replace('/compte');
      router.refresh();
    } catch {
      setErreur(true);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-xl px-4 py-8 sm:py-14">
      <div className="mb-5 flex items-center justify-between text-sm font-semibold text-muted-foreground">
        <span>{t('progression', { etape: etape + 1, total: 3 })}</span>
        <span aria-hidden className="flex gap-1.5">
          {[0, 1, 2].map((numero) => (
            <span
              key={numero}
              className={`h-2 w-9 rounded-pill transition-colors motion-safe:duration-300 ${numero <= etape ? 'bg-primary' : 'bg-border'}`}
            />
          ))}
        </span>
      </div>

      <div className="rounded-card border border-border bg-background p-5 sm:p-8">
        {etape === 0 ? (
          <div>
            <h1 className="font-display text-3xl font-extrabold">{t('prenomTitre')}</h1>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t('prenomIntro')}</p>
            <label className="mt-6 block">
              <span className="mb-1 block text-sm font-semibold">{t('prenomLabel')}</span>
              <input
                type="text"
                autoComplete="given-name"
                autoFocus
                required
                minLength={2}
                maxLength={40}
                value={prenom}
                onChange={(event) => setPrenom(event.target.value)}
                className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
              />
            </label>
          </div>
        ) : null}

        {etape === 1 ? (
          <div>
            <h1 className="font-display text-3xl font-extrabold">{t('genreTitre')}</h1>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t('genreIntro')}</p>
            <div className="mt-5 grid gap-3">
              {(['F', 'M', 'X'] as const).map((choix) => (
                <button
                  key={choix}
                  type="button"
                  aria-pressed={genre === choix}
                  onClick={() => setGenre(choix)}
                  className={`touch-48 rounded-card border px-4 py-3 text-left font-semibold transition-colors motion-safe:duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${genre === choix ? 'border-primary bg-soft text-primary' : 'border-border bg-background hover:bg-soft'}`}
                >
                  {t(`genre.${choix}`)}
                </button>
              ))}
            </div>
            <div
              data-universe="beaute"
              data-gender={genre.toLowerCase()}
              className="mt-5 rounded-card bg-soft p-4 transition-colors motion-safe:duration-500"
            >
              <p className="text-sm font-semibold text-muted-foreground">{t('apercuTitre')}</p>
              <div className="mt-3 rounded-card bg-primary p-4 text-primary-foreground transition-colors motion-safe:duration-500">
                <p className="font-display text-lg font-extrabold">{t('apercuCarte', { prenom: prenom.trim() || t('apercuPrenom') })}</p>
                <span className="mt-3 inline-flex rounded-pill bg-background px-3 py-1 text-sm font-semibold text-foreground">
                  {t('apercuBouton')}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {etape === 2 ? (
          <div>
            <h1 className="font-display text-3xl font-extrabold">{t('regionTitre')}</h1>
            <p className="mt-2 leading-relaxed text-muted-foreground">{t('regionIntro')}</p>
            <div role="radiogroup" aria-label={t('regionLabel')} className="mt-5 grid gap-2 sm:grid-cols-2">
              {regions.map((region) => (
                <button
                  key={region.id}
                  type="button"
                  role="radio"
                  aria-checked={regionId === region.id}
                  onClick={() => setRegionId(region.id)}
                  className={`touch-48 flex items-center gap-3 rounded-card border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${regionId === region.id ? 'border-primary bg-soft' : 'border-border bg-background hover:bg-soft'}`}
                >
                  <MapPin aria-hidden className="size-5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{region.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      {t(`livraison.${region.availability}`)}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {erreur ? (
          <p role="alert" className="mt-4 rounded-card bg-soft p-3 text-sm font-semibold text-piment">
            {t('erreur')}
          </p>
        ) : null}

        <div className="mt-7 flex items-center justify-between gap-3">
          {etape > 0 ? (
            <button
              type="button"
              onClick={() => {
                setErreur(false);
                setEtape(etape - 1);
              }}
              className="touch-48 inline-flex items-center gap-2 rounded-pill border border-border px-4 font-semibold focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ArrowLeft aria-hidden className="size-5" />
              {t('retour')}
            </button>
          ) : <span />}
          {etape < 2 ? (
            <button
              type="button"
              onClick={suivant}
              className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {t('continuer')}
              <ArrowRight aria-hidden className="size-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void terminer()}
              disabled={enCours || !regionId}
              className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-bold text-primary-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              {enCours ? t('enregistrement') : t('terminer')}
              <ArrowRight aria-hidden className="size-5" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
