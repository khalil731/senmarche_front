'use client';

import { useEffect, useState } from 'react';

import { useLocale } from 'next-intl';

import { ArrowLeft, Mail, Phone } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { annoncer } from '@/components/layout/annonces';
import { authClient } from '@/lib/auth-client';
import { normaliserTelephoneSenegal, telephoneSenegalSchema } from '@/features/auth/phone';
import { z } from 'zod';

const emailConnexionSchema = z.email().max(120);

export function ConnexionForm({
  googleCallbackUrl,
  suite = null,
  emailDisponible = false,
  smsDisponible = true,
}: {
  googleCallbackUrl: string;
  emailDisponible?: boolean;
  smsDisponible?: boolean;
  /** Page demandée avant la connexion, déjà validée par le serveur. */
  suite?: string | null;
}) {
  const t = useTranslations('connexion');
  const locale = useLocale();
  // Le téléphone reste l'entrée par défaut ; l'e-mail prend le relais
  // quand aucun SMS n'est disponible (préproduction sans Orange SMS).
  const [canal, setCanal] = useState<'email' | 'telephone'>(
    emailDisponible && !smsDisponible ? 'email' : 'telephone',
  );
  const [email, setEmail] = useState('');
  const [attente, setAttente] = useState(0);
  useEffect(() => {
    if (attente <= 0) return;
    const timer = setTimeout(() => setAttente(attente - 1), 1000);
    return () => clearTimeout(timer);
  }, [attente]);
  const [telephone, setTelephone] = useState('');
  const [code, setCode] = useState('');
  const [etape, setEtape] = useState<'telephone' | 'code'>('telephone');
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  async function envoyerCode(evenement?: React.FormEvent<HTMLFormElement>) {
    evenement?.preventDefault();
    if (attente > 0 || enCours) return;
    const numero = normaliserTelephoneSenegal(telephone);
    if (canal === 'telephone' && !telephoneSenegalSchema.safeParse(numero).success) {
      setErreur(t('telephoneInvalide'));
      return;
    }
    if (canal === 'email' && !emailConnexionSchema.safeParse(email.trim()).success) {
      setErreur(t('emailInvalide'));
      return;
    }

    if (canal === 'telephone') setTelephone(numero);
    setErreur(null);
    setEnCours(true);
    try {
      const resultat =
        canal === 'email'
          ? await authClient.emailOtp.sendVerificationOtp({
              email: email.trim().toLowerCase(),
              type: 'sign-in',
            })
          : await authClient.phoneNumber.sendOtp({ phoneNumber: numero });
      if (resultat.error) {
        setErreur(t('erreur'));
        return;
      }
      setCode('');
      setAttente(60);
      setEtape('code');
    } catch {
      setErreur(t('erreur'));
    } finally {
      setEnCours(false);
    }
  }

  async function verifierCode(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    setErreur(null);
    setEnCours(true);
    try {
      const resultat =
        canal === 'email'
          ? await authClient.signIn.emailOtp({ email: email.trim().toLowerCase(), otp: code })
          : await authClient.phoneNumber.verify({ phoneNumber: telephone, code });
      if (resultat.error) {
        setErreur(t('codeInvalide'));
        return;
      }
      const utilisateur = resultat.data?.user as { firstName?: string | null } | undefined;
      annoncer({ cle: 'connexion', nom: utilisateur?.firstName ?? '' });
      // Retour par la page de connexion : c'est le serveur, qui relit les
      // rôles en base, qui choisit l'espace (compte, tableau de bord, tournée).
      window.location.replace(
        '/' + locale + '/connexion' + (suite ? '?suite=' + encodeURIComponent(suite) : ''),
      );
    } catch {
      setErreur(t('codeInvalide'));
    } finally {
      setEnCours(false);
    }
  }

  async function connecterAvecGoogle() {
    setErreur(null);
    setEnCours(true);
    try {
      const resultat = await authClient.signIn.social({
        provider: 'google',
        callbackURL: googleCallbackUrl,
      });
      if (resultat.error) setErreur(t('erreur'));
    } catch {
      setErreur(t('erreur'));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-card border border-border bg-background p-5 sm:p-7">
        <p className="text-sm font-bold text-primary">Sen Marché</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold">{t('titre')}</h1>
        <p className="mt-2 leading-relaxed text-muted-foreground">
          {t(canal === 'email' ? 'introEmail' : 'intro')}
        </p>
        <ol className="mt-5 grid gap-2 rounded-card bg-soft p-4 text-sm leading-relaxed">
          <li>
            <strong>1.</strong> {t(canal === 'email' ? 'etapeEmail' : 'etapeTelephone')}
          </li>
          <li>
            <strong>2.</strong> {t(canal === 'email' ? 'etapeCodeEmail' : 'etapeCode')}
          </li>
          <li>
            <strong>3.</strong> {t('etapeCompte')}
          </li>
        </ol>

        {etape === 'telephone' && emailDisponible && smsDisponible && (
          <div className="mt-5 flex gap-2" role="group" aria-label={t('choixCanal')}>
            {(['email', 'telephone'] as const).map((option) => (
              <button
                key={option}
                type="button"
                disabled={enCours}
                aria-pressed={canal === option}
                onClick={() => {
                  setCanal(option);
                  setErreur(null);
                }}
                className={`touch-48 flex-1 rounded-pill border px-3 font-semibold ${canal === option ? 'border-primary bg-soft text-primary' : 'border-border'}`}
              >
                {t(option === 'email' ? 'canalEmail' : 'canalSms')}
              </button>
            ))}
          </div>
        )}
        {!emailDisponible && !smsDisponible && (
          <p role="alert" className="mt-4 rounded-card bg-soft p-4">
            {t('indisponible')}
          </p>
        )}
        {etape === 'telephone' ? (
          <form onSubmit={envoyerCode} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">
                {t(canal === 'email' ? 'emailLabel' : 'telephoneLabel')}
              </span>
              <span className="flex h-12 items-center gap-2 rounded-pill border border-border px-4 focus-within:outline-2 focus-within:outline-primary">
                {canal === 'email' ? (
                  <Mail aria-hidden className="size-5 text-muted-foreground" />
                ) : (
                  <Phone aria-hidden className="size-5 text-muted-foreground" />
                )}
                <input
                  type={canal === 'email' ? 'email' : 'tel'}
                  autoComplete={canal === 'email' ? 'email' : 'tel'}
                  inputMode={canal === 'email' ? 'email' : 'tel'}
                  maxLength={120}
                  required
                  value={canal === 'email' ? email : telephone}
                  onChange={(event) =>
                    canal === 'email'
                      ? setEmail(event.target.value)
                      : setTelephone(event.target.value)
                  }
                  placeholder={t(canal === 'email' ? 'emailPlaceholder' : 'telephonePlaceholder')}
                  className="min-w-0 flex-1 bg-transparent outline-none"
                />
              </span>
            </label>
            <button
              type="submit"
              disabled={enCours || attente > 0 || (!emailDisponible && !smsDisponible)}
              className="touch-48 w-full rounded-pill bg-primary px-5 font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {enCours
                ? t('envoi')
                : attente > 0
                  ? t('attente', { secondes: attente })
                  : t(canal === 'email' ? 'envoyerCodeEmail' : 'envoyerCode')}
            </button>
          </form>
        ) : (
          <form onSubmit={verifierCode} className="mt-6 space-y-4">
            <p className="rounded-card bg-soft p-4 text-sm leading-relaxed break-words text-foreground">
              {canal === 'email'
                ? t('codeEnvoyeEmail', { email: email.trim() })
                : t('codeEnvoye', { telephone })}
              <br />
              {t('codeExplication')}
            </p>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold">{t('codeLabel')}</span>
              <input
                type="text"
                autoFocus
                autoComplete="one-time-code"
                inputMode="numeric"
                pattern="[0-9]*"
                minLength={6}
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder={t('codePlaceholder')}
                className="touch-48 w-full rounded-pill border border-border bg-background px-4 text-center text-xl tracking-[0.4em] focus-visible:outline-2 focus-visible:outline-primary"
              />
            </label>
            <button
              type="submit"
              disabled={enCours || code.length !== 6}
              className="touch-48 w-full rounded-pill bg-primary px-5 font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {enCours ? t('verification') : t('verifierCode')}
            </button>
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <button
                type="button"
                onClick={() => {
                  setEtape('telephone');
                  setCode('');
                  setErreur(null);
                }}
                className="touch-48 inline-flex items-center gap-1 rounded-pill px-2 font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary"
              >
                <ArrowLeft aria-hidden className="size-4" />
                {t(canal === 'email' ? 'modifierEmail' : 'modifierTelephone')}
              </button>
              <button
                type="button"
                disabled={enCours || attente > 0}
                onClick={() => void envoyerCode()}
                className="touch-48 rounded-pill px-2 font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
              >
                {attente > 0 ? t('attente', { secondes: attente }) : t('renvoyerCode')}
              </button>
            </div>
          </form>
        )}

        {erreur ? (
          <p
            role="alert"
            className="mt-4 rounded-card bg-soft p-3 text-sm font-semibold text-piment"
          >
            {erreur}
          </p>
        ) : null}

        <p className="mt-5 text-xs leading-relaxed text-muted-foreground">{t('confidentialite')}</p>

        {googleCallbackUrl ? (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
              <span aria-hidden className="h-px flex-1 bg-border" />
              {t('ou')}
              <span aria-hidden className="h-px flex-1 bg-border" />
            </div>
            <button
              type="button"
              disabled={enCours}
              onClick={() => void connecterAvecGoogle()}
              className="touch-48 flex w-full items-center justify-center gap-3 rounded-pill border border-border bg-background px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              <span aria-hidden className="font-extrabold text-primary">
                G
              </span>
              {t('google')}
            </button>
          </>
        ) : null}
      </div>
    </section>
  );
}
