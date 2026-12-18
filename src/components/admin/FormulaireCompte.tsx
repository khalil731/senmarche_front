'use client';
import { libelles } from '@/features/admin/permissions';

import { useState, type FormEvent } from 'react';

import { useRouter } from 'next/navigation';

import { UserPlus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { creerCompte } from '@/features/admin/utilisateurs-action';
import { normaliserTelephoneSenegal } from '@/features/auth/phone';

/**
 * Ouvrir le compte d'un collaborateur (tâche 3.6).
 *
 * Il n'y a **pas de mot de passe** à saisir ni à transmettre : le compte est
 * ouvert avec un numéro, et la personne se connecte elle-même par code SMS.
 * `CLIENT` est coché d'office et n'est pas décochable — tout le monde commande.
 */
export function FormulaireCompte({
  rolesPossibles,
  profils,
}: {
  profils: import('@/features/admin/profils').Profil[];
  rolesPossibles: string[];
}) {
  const t = useTranslations('admin.utilisateurs');
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [profil, setProfil] = useState('');
  const [roles, setRoles] = useState<string[]>(['CLIENT']);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  function basculerRole(role: string) {
    if (role === 'CLIENT') return;
    setRoles((actuels) =>
      actuels.includes(role) ? actuels.filter((item) => item !== role) : [...actuels, role],
    );
  }

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await creerCompte({
        firstName,
        lastName,
        phone: normaliserTelephoneSenegal(phone),
        email: email.trim(),
        roles,
        profil,
      });
      if (reponse.success) {
        setMessage([t('compteCree'), reponse.mail].join(' '));
        setFirstName('');
        setLastName('');
        setPhone('');
        setEmail('');
        setRoles(['CLIENT']);
        setProfil('');
        setOuvert(false);
        router.refresh();
        return;
      }
      const connus = [
        'invalid',
        'forbidden',
        'telephone-pris',
        'email-pris',
        'role-inconnu',
        'reserve-super-admin',
        'client-obligatoire',
        'aucun-changement',
      ];
      setMessage(t(`erreurs.${connus.includes(reponse.reason) ? reponse.reason : 'erreur'}`));
    } catch {
      setMessage(t('erreurs.erreur'));
    } finally {
      setEnCours(false);
    }
  }

  if (!ouvert) {
    return (
      <p className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setOuvert(true)}
          className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <UserPlus aria-hidden className="size-5" />
          {t('creerCompte')}
        </button>
        <span role="status" aria-live="polite" className="text-sm font-semibold">
          {message}
        </span>
      </p>
    );
  }

  const classeTexte =
    'touch-48 mt-1 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

  return (
    <form
      data-confirmer="Enregistrer ces données et appliquer les changements."
      onSubmit={(event) => void envoyer(event)}
      className="mt-5 rounded-card border border-border bg-background p-5"
    >
      <h2 className="font-display text-lg font-bold">{t('nouveauCompte')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('sansMotDePasse')}</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <p>
          <label htmlFor="compte-prenom" className="text-sm font-semibold">
            {t('prenom')}
          </label>
          <input
            id="compte-prenom"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value.slice(0, 40))}
            required
            minLength={2}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="compte-nom" className="text-sm font-semibold">
            {t('nomFacultatif')}
          </label>
          <input
            id="compte-nom"
            value={lastName}
            onChange={(event) => setLastName(event.target.value.slice(0, 40))}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="compte-telephone" className="text-sm font-semibold">
            {t('telephone')}
          </label>
          <input
            id="compte-telephone"
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            onBlur={() => setPhone(normaliserTelephoneSenegal(phone))}
            required
            placeholder="77 123 45 67"
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="compte-email" className="text-sm font-semibold">
            {t('emailFacultatif')}
          </label>
          <input
            id="compte-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value.slice(0, 120))}
            className={classeTexte}
          />
        </p>
      </div>

      {roles.includes('AGENT') && (
        <label className="block">
          Profil agent
          <select
            required
            className="block w-full rounded-xl border p-3"
            value={profil}
            onChange={(e) => setProfil(e.target.value)}
          >
            <option value="">Choisir un profil</option>
            {profils.map((p) => (
              <option key={p.nom} value={p.nom}>
                {p.nom} · {p.actions.map((a) => libelles[a]).join(', ')}
              </option>
            ))}
          </select>
        </label>
      )}
      <fieldset className="mt-5">
        <legend className="text-sm font-semibold">{t('rolesDuCompte')}</legend>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {rolesPossibles.map((role) => (
            <label key={role} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={roles.includes(role)}
                disabled={
                  role === 'CLIENT' ||
                  (role !== 'AGENT' && roles.includes('AGENT')) ||
                  (role === 'AGENT' && roles.some((r) => r !== 'CLIENT' && r !== 'AGENT'))
                }
                onChange={() => basculerRole(role)}
                className="size-5 accent-primary"
              />
              {t(`roles.${role}`)}
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{t('clientObligatoire')}</p>
      </fieldset>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours || firstName.trim().length < 2 || phone.trim().length < 9}
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-6 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {enCours ? t('creation') : t('ouvrirLeCompte')}
        </button>
        <button
          type="button"
          onClick={() => setOuvert(false)}
          className="touch-48 inline-flex items-center rounded-pill border border-border px-6 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('renoncer')}
        </button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {message}
        </p>
      </div>
    </form>
  );
}
