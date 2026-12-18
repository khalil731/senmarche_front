'use client';

import { useState, type FormEvent } from 'react';
import { ContactRound } from 'lucide-react';

import { useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';

import type { Locale } from '@/config/site';
import { emailAffichable } from '@/features/auth/email';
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
  // L'adresse technique créée à l'inscription par OTP n'est pas une adresse :
  // le champ s'ouvre vide tant que le client n'en a pas déclaré une.
  const [courriel, setCourriel] = useState(emailAffichable(email) ?? '');
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<'generale' | 'email-pris' | null>(null);
  const [enregistre, setEnregistre] = useState(false);

  async function enregistrer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnCours(true);
    setErreur(null);
    setEnregistre(false);
    try {
      const resultat = await enregistrerProfil({
        firstName,
        gender,
        locale: language,
        preferredRegionId,
        email: courriel.trim(),
      });
      if (!resultat.success) {
        setErreur(resultat.reason === 'email-pris' ? 'email-pris' : 'generale');
        return;
      }
      setEnregistre(true);
      document.documentElement.dataset.gender = gender.toLowerCase();
      window.localStorage.setItem('senmarche:genre', gender.toLowerCase());
      if (resultat.locale !== locale) router.replace('/compte', { locale: resultat.locale });
      else router.refresh();
    } catch {
      setErreur('generale');
    } finally {
      setEnCours(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void enregistrer(event)}
      className="carteCompte p-5 sm:p-7"
    >
      <h2 className="titreSection">
        <ContactRound aria-hidden />
        {t('titre')}
      </h2>
      {telephone ? (
        <dl className="mt-4 text-sm">
          <dt className="font-semibold">{t('telephone')}</dt>
          <dd>{telephone}</dd>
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
            <option value="en">{t('langues.en')}</option>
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
        <label className="block text-sm font-semibold sm:col-span-2">
          <span className="mb-1 block">{t('emailFacultatif')}</span>
          <input
            type="email"
            value={courriel}
            onChange={(event) => setCourriel(event.target.value)}
            maxLength={120}
            autoComplete="email"
            placeholder={t('emailPlaceholder')}
            className="touch-48 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-primary"
          />
          <span className="mt-1 block text-xs font-normal text-muted-foreground">
            {t('emailExplication')}
          </span>
        </label>
      </div>
      {erreur ? (
        <p role="alert" className="mt-4 text-sm font-semibold text-piment">
          {erreur === 'email-pris' ? t('emailPris') : t('erreur')}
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
