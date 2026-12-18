'use client';
import { codes, libelles, standard } from '@/features/admin/permissions';
import { useState, useActionState } from 'react';
import { creerProfil, publierEvenement, supprimerProfil } from '@/features/admin/profil-action';
export function Profils({
  liste,
  superAdmin,
}: {
  superAdmin: boolean;
  liste: import('@/features/admin/profils').Profil[];
}) {
  const [retour, retirer, attente] = useActionState(supprimerProfil, '');
  const [nom, setNom] = useState('');
  const choix = liste.find((p) => p.nom === nom);
  const [message, action, pending] = useActionState(creerProfil, '');
  return (
    <>
      <section className="my-5 rounded-card border bg-background p-5" id="profils">
        <h2 className="font-display text-xl font-bold">Profils enregistrés · {liste.length}</h2>
        {liste.map((p) => (
          <form
            key={p.nom}
            action={retirer}
            data-confirmer={'Supprimer le profil ' + p.nom + ' ?'}
            className="flex flex-wrap items-center gap-3 border-b py-4"
          >
            <input type="hidden" name="nom" value={p.nom} />
            <div className="flex-1">
              <strong>{p.nom}</strong>
              <p className="text-sm">{p.actions.map((a) => libelles[a]).join(' · ')}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setNom(p.nom);
                document.getElementById('editeur')?.scrollIntoView();
              }}
            >
              Modifier
            </button>
            <button disabled={attente} className="text-piment">
              Supprimer
            </button>
          </form>
        ))}
        <p role="status">{retour}</p>
      </section>
      <form
        id="editeur"
        data-confirmer="Enregistrer ces données et appliquer les changements."
        action={action}
        className="my-5 space-y-4 rounded-card border border-border bg-background p-5"
      >
        <h2 className="font-display text-xl font-bold">Profils agents</h2>
        <select
          className="w-full rounded-xl border p-3"
          aria-label="Profil à modifier"
          value={nom}
          onChange={(e) => setNom(e.target.value)}
        >
          <option value="">Créer un nouveau profil</option>
          {liste.map((p) => (
            <option key={p.nom} value={p.nom}>
              Modifier · {p.nom}
            </option>
          ))}
        </select>
        <input
          key={nom}
          defaultValue={nom}
          readOnly={!!choix}
          className="w-full rounded-xl border p-3"
          name="nom"
          required
          minLength={2}
          maxLength={48}
          placeholder="Nom du profil"
          aria-label="Nom du profil"
        />
        <div key={nom + '-actions'} className="flex flex-wrap gap-5">
          {codes
            .filter((a) => superAdmin || standard(a))
            .map((a) => (
              <label key={a}>
                <input
                  type="checkbox"
                  name="actions"
                  value={a}
                  defaultChecked={choix?.actions.includes(a)}
                />{' '}
                {libelles[a]}
              </label>
            ))}
        </div>
        {choix && (
          <p className="text-sm">
            <input type="hidden" name="modifier" value="on" />
            Les modifications s’appliqueront à tous les agents de ce profil.
          </p>
        )}
        <button
          disabled={pending}
          className="rounded-pill bg-primary px-5 py-3 text-primary-foreground"
        >
          Enregistrer le profil
        </button>
        {message && <p role={message.startsWith('Profil ') ? 'status' : 'alert'}>{message}</p>}
      </form>
    </>
  );
}

export function Evenement() {
  const [message, action, pending] = useActionState(publierEvenement, '');
  return (
    <details className="my-5 rounded-card border border-border bg-background p-5">
      <summary className="cursor-pointer font-bold">Annonce de la page d’accueil</summary>
      <form
        data-confirmer="Mettre à jour l’annonce visible par tous les comptes ?"
        action={action}
        className="space-y-3 pt-3"
      >
        <textarea
          className="w-full rounded-xl border p-3"
          name="texte"
          maxLength={240}
          aria-label="Événement"
          placeholder="Message à tous les comptes connectés. Laisser vide pour retirer l’annonce."
        />
        <button
          disabled={pending}
          className="rounded-pill bg-primary px-5 py-3 text-primary-foreground"
        >
          Mettre à jour
        </button>
        {message && <p role="status">{message}</p>}
      </form>
    </details>
  );
}
