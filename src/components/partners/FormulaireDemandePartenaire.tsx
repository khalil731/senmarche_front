'use client';

import { useState, type FormEvent } from 'react';

import { Send } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { normaliserTelephoneSenegal } from '@/features/auth/phone';
import { envoyerDemandePartenaire } from '@/features/partners/demande-action';
import {
  LONGUEUR_MAX_MESSAGE,
  TYPES_PARTENAIRE,
  type TypePartenaire,
} from '@/features/partners/demande';

/**
 * « Je veux vendre mes produits » (tâche 1.11).
 *
 * Quatre champs et une case : on demande ce qu'il faut pour rappeler, rien de
 * plus. Pas de numéro de paiement — Sen Marché achète, et les modalités se
 * discutent de vive voix. Le téléphone est normalisé à la saisie (9 chiffres ou
 * +221…), mais c'est le serveur qui valide.
 */
export function FormulaireDemandePartenaire() {
  const t = useTranslations('demandePartenaire');
  const [type, setType] = useState<TypePartenaire>('VENDEUSE_MARCHE');
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [lieu, setLieu] = useState('');
  const [message, setMessage] = useState('');
  const [consentement, setConsentement] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [etat, setEtat] = useState<'repos' | 'envoyee' | 'deja' | 'invalide' | 'erreur'>('repos');

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnCours(true);
    setEtat('repos');
    try {
      const resultat = await envoyerDemandePartenaire({
        type,
        nom,
        telephone: normaliserTelephoneSenegal(telephone),
        lieu,
        message,
        consentement,
      });
      if (!resultat.success) {
        setEtat(resultat.reason === 'invalid' ? 'invalide' : 'erreur');
        return;
      }
      setEtat(resultat.etat === 'deja-enregistree' ? 'deja' : 'envoyee');
    } catch {
      setEtat('erreur');
    } finally {
      setEnCours(false);
    }
  }

  if (etat === 'envoyee' || etat === 'deja') {
    return (
      <div
        role="status"
        className="rounded-card border border-primary bg-soft p-5 sm:p-7"
        aria-live="polite"
      >
        <h2 className="font-display text-xl font-bold">{t('merciTitre')}</h2>
        <p className="mt-2 text-muted-foreground">
          {etat === 'deja' ? t('dejaEnregistree') : t('merciTexte')}
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => void envoyer(event)}
      className="rounded-card border border-border bg-background p-5 sm:p-7"
    >
      <fieldset>
        <legend className="text-sm font-semibold">{t('typeLabel')}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {TYPES_PARTENAIRE.map((valeur) => (
            <label
              key={valeur}
              className="touch-48 flex cursor-pointer items-center gap-3 rounded-card border border-border px-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary"
            >
              <input
                type="radio"
                name="type"
                value={valeur}
                checked={type === valeur}
                onChange={() => setType(valeur)}
                className="size-5 accent-primary"
              />
              <span className="font-medium">{t(`types.${valeur}`)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label htmlFor="demande-nom" className="mt-5 block text-sm font-semibold">
        {t('nomLabel')}
      </label>
      <input
        id="demande-nom"
        name="nom"
        value={nom}
        onChange={(event) => setNom(event.target.value)}
        required
        minLength={2}
        maxLength={80}
        autoComplete="organization"
        className="touch-48 mt-2 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      />

      <label htmlFor="demande-telephone" className="mt-4 block text-sm font-semibold">
        {t('telephoneLabel')}
      </label>
      <input
        id="demande-telephone"
        name="telephone"
        type="tel"
        inputMode="tel"
        value={telephone}
        onChange={(event) => setTelephone(event.target.value)}
        onBlur={() => setTelephone((valeur) => normaliserTelephoneSenegal(valeur))}
        required
        autoComplete="tel"
        aria-describedby="demande-telephone-aide"
        className="touch-48 mt-2 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      />
      <p id="demande-telephone-aide" className="mt-1 text-xs text-muted-foreground">
        {t('telephoneAide')}
      </p>

      <label htmlFor="demande-lieu" className="mt-4 block text-sm font-semibold">
        {t('lieuLabel')}
      </label>
      <input
        id="demande-lieu"
        name="lieu"
        value={lieu}
        onChange={(event) => setLieu(event.target.value)}
        maxLength={80}
        className="touch-48 mt-2 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      />

      <label htmlFor="demande-message" className="mt-4 block text-sm font-semibold">
        {t('messageLabel')}
      </label>
      <textarea
        id="demande-message"
        name="message"
        value={message}
        onChange={(event) => setMessage(event.target.value.slice(0, LONGUEUR_MAX_MESSAGE))}
        maxLength={LONGUEUR_MAX_MESSAGE}
        rows={4}
        className="mt-2 w-full rounded-card border border-border bg-background p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      />

      <label className="mt-5 flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="consentement"
          checked={consentement}
          onChange={(event) => setConsentement(event.target.checked)}
          required
          className="mt-1 size-5 accent-primary"
        />
        <span>{t('consentement')}</span>
      </label>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours}
          className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Send aria-hidden className="size-5" />
          {enCours ? t('envoiEnCours') : t('envoyer')}
        </button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {etat === 'invalide' ? t('erreurSaisie') : null}
          {etat === 'erreur' ? t('erreurServeur') : null}
        </p>
      </div>
    </form>
  );
}
