'use client';
import { useTranslations } from 'next-intl';
import { useActionState } from 'react';
import { enregistrerParrain } from '@/features/fidelite/parrainage-action';
export function Parrainage() {
  const t = useTranslations('fidelite');
  const [ok, action, attente] = useActionState(enregistrerParrain, null);
  return (
    <form action={action} className="mt-4 grid gap-2">
      <label className="grid gap-2 text-sm">
        {t('saisir')}
        <input
          className="min-w-0 rounded-xl border bg-background p-3"
          required
          name="code"
          maxLength={100}
          autoCapitalize="none"
          spellCheck={false}
        />
      </label>
      <button
        className="rounded-xl bg-primary px-4 py-3 font-bold text-white disabled:opacity-50"
        disabled={attente}
      >
        {t('valider')}
      </button>
      {ok === false && <p role="alert">{t('refus')}</p>}
    </form>
  );
}
