'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { basculerBlocage, changerRoles } from '@/features/admin/utilisateurs-action';

/**
 * Un compte et ses rôles (tâche 3.6).
 *
 * Les rôles cochables sont ceux que l'acteur a le droit de toucher : la liste
 * vient du serveur. Les autres rôles du compte restent affichés en texte, pour
 * qu'un gestionnaire voie qu'il a affaire à un administrateur sans pouvoir y
 * toucher.
 */
export function LigneUtilisateur({
  utilisateur,
  modifiables,
  estMoi,
}: {
  utilisateur: {
    id: string;
    nom: string;
    phone: string;
    phoneVerified: boolean;
    roles: string[];
    isBlocked: boolean;
    commandes: number;
  };
  modifiables: string[];
  estMoi: boolean;
}) {
  const t = useTranslations('admin.utilisateurs');
  const router = useRouter();
  const [roles, setRoles] = useState<string[]>(utilisateur.roles);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  const inchange =
    roles.length === utilisateur.roles.length &&
    roles.every((role) => utilisateur.roles.includes(role));

  async function executer(action: () => Promise<{ success: boolean; reason?: string }>) {
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await action();
      if (reponse.success) {
        setMessage(t('fait'));
        router.refresh();
        return;
      }
      const connus = [
        'invalid',
        'forbidden',
        'introuvable',
        'role-inconnu',
        'reserve-super-admin',
        'client-obligatoire',
        'auto-retrait',
        'auto-blocage',
        'aucun-changement',
      ];
      setMessage(t(`erreurs.${connus.includes(reponse.reason ?? '') ? reponse.reason : 'erreur'}`));
    } catch {
      setMessage(t('erreurs.erreur'));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <li className="rounded-card border border-border bg-background p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-display font-bold">
          {utilisateur.nom}
          {estMoi ? ` · ${t('moi')}` : ''}
        </p>
        <p className="text-xs text-muted-foreground">
          {utilisateur.phone || '—'}
          {utilisateur.phoneVerified ? '' : ` · ${t('nonVerifie')}`} ·{' '}
          {t('commandes', { nombre: utilisateur.commandes })}
          {utilisateur.isBlocked ? ` · ${t('bloque')}` : ''}
        </p>
      </div>

      <fieldset className="mt-3">
        <legend className="sr-only">{t('rolesDe', { nom: utilisateur.nom })}</legend>
        <div className="flex flex-wrap gap-2">
          {utilisateur.roles
            .filter((role) => !modifiables.includes(role))
            .map((role) => (
              <span
                key={role}
                className="inline-flex items-center rounded-pill bg-soft px-3 py-1 text-xs font-semibold"
              >
                {t(`roles.${role}`)}
              </span>
            ))}
          {modifiables.map((role) => (
            <label
              key={role}
              className="touch-48 inline-flex items-center gap-2 rounded-pill border border-border px-3 text-sm font-semibold"
            >
              <input
                type="checkbox"
                checked={roles.includes(role)}
                onChange={(event) =>
                  setRoles((precedent) =>
                    event.target.checked
                      ? [...precedent, role]
                      : precedent.filter((valeur) => valeur !== role),
                  )
                }
                className="size-5 accent-primary"
              />
              {t(`roles.${role}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={enCours || inchange}
          onClick={() => void executer(() => changerRoles({ userId: utilisateur.id, roles }))}
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {t('enregistrerRoles')}
        </button>
        <button
          type="button"
          disabled={enCours || (estMoi && !utilisateur.isBlocked)}
          onClick={() =>
            void executer(() =>
              basculerBlocage({ userId: utilisateur.id, bloquer: !utilisateur.isBlocked }),
            )
          }
          className="touch-48 inline-flex items-center rounded-pill border border-border px-5 text-sm font-semibold disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {utilisateur.isBlocked ? t('debloquer') : t('bloquer')}
        </button>
        <span role="status" aria-live="polite" className="text-xs font-semibold">
          {message}
        </span>
      </div>
    </li>
  );
}
