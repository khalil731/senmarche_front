'use client';

import { useState, type FormEvent } from 'react';

import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';

import type { Locale } from '@/config/site';
import { enregistrerProfil } from '@/features/account/profile-action';

type Genre = 'F' | 'M' | 'X';
type Region = { id: string; name: string; availability: 'AVAILABLE' | 'SOON' | 'LATER' };

export function ProfilClient({
  prenom,
  genre,
  locale,
  langueInitiale,
  regionId,
  regions,
  telephone,
  email,
}: {
  prenom: string;
  genre: Genre;
  locale: Locale;
  langueInitiale: Locale;
  regionId: string;
  regions: Region[];
  telephone: string | null;
  email: string | null;
}) {
  const t = useTranslations('profil');
  const router = useRouter();
  const [firstName, setFirstName] = useState(prenom);
  const [gender, setGender] = useState<Genre>(genre);
  const [language, setLanguage] = useState<Locale>(langueInitiale);
  const [preferredRegionId, setPreferredRegionId] = useState(regionId);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState(false);
  const [enregistre, setEnregistre] = useState(false);

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnCours(true);
    setErreur(false);
    setEnregistre(false);
    try {
      const resultat = await enregistrerProfil({
        firstName,
        gender,
        locale: language,
        preferredRegionId,
      });
      if (!resultat.success) {
        setErreur(true);
        return;
      }
      setEnregistre(true);
      document.documentElement.dataset.gender = gender.toLowerCase();
      window.localStorage.setItem('senmarche:genre', gender.toLowerCase());
      if (resultat.locale !== locale) router.replace('/compte', { locale: resultat.locale });
      else router.refresh();
    } catch {
      setErreur(true);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void enregistrer(event)}
      className="rounded-card border border-border bg-background p-5 sm:p-7"
    >
      <h2 className="font-display text-xl font-bold">{t('titre')}</h2>
      {telephone || email ? (
        <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
          {telephone ? (
            <div>
              <dt className="font-semibold">{t('telephone')}</dt>
              <dd>{telephone}</dd>
            </div>
          ) : null}
          {email ? (
            <div>
              <dt className="font-semibold">{t('email')}</dt>
              <dd>{email}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          <span className="mb-1 block">{t('prenom')}</span>
          <input
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            minLength={2}
            maxLength={40}
            autoComplete="given-name"
            required
            className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
          />
        </label>
        <label className="block text-sm font-semibold">
          <span className="mb-1 block">{t('genre')}</span>
          <select
            value={gender}
            onChange={(event) => setGender(event.target.value as Genre)}
            className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
          >
            {(['F', 'M', 'X'] as const).map((value) => (
              <option key={value} value={value}>
                {t(`genres.${value}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          <span className="mb-1 block">{t('langue')}</span>
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value as Locale)}
            className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
          >
            <option value="fr">{t('langues.fr')}</option>
            <option value="wo">{t('langues.wo')}</option>
          </select>
        </label>
        <label className="block text-sm font-semibold">
          <span className="mb-1 block">{t('region')}</span>
          <select
            value={preferredRegionId}
            onChange={(event) => setPreferredRegionId(event.target.value)}
            required
            className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
          >
            {regions.map((region) => (
              <option key={region.id} value={region.id}>
                {region.name} — {t(`disponibilite.${region.availability}`)}
              </option>
            ))}
          </select>
        </label>
      </div>
      {erreur ? (
        <p role="alert" className="mt-4 text-sm font-semibold text-piment">
          {t('erreur')}
        </p>
      ) : null}
      {enregistre ? (
        <p role="status" className="mt-4 text-sm font-semibold text-primary">
          {t('enregistre')}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={enCours}
        className="touch-48 mt-5 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
      >
        {enCours ? t('enregistrement') : t('sauver')}
      </button>
    </form>
  );
}
