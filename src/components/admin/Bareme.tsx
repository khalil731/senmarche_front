'use client';
import { useActionState } from 'react';
import { modifierBareme } from '@/features/admin/fidelite-action';
const champs = {
  fcfaParPoint: 'F CFA pour gagner un point',
  bonusPremiereCommande: 'Première commande livrée',
  bonusAvis: 'Avis client',
  bonusParrainage: 'Parrainage',
};
export function Bareme({ valeurs }: { valeurs: Record<keyof typeof champs, number> }) {
  const [msg, action, pending] = useActionState(modifierBareme, '');
  return (
    <form
      className="filtres"
      data-confirmer="Appliquer ce barème aux prochaines opérations ? Les soldes acquis restent inchangés."
      action={action}
    >
      <p className="w-full">
        Les bonus sont exprimés en points. Mettez un bonus à zéro pour le désactiver. Une tranche de
        100 F CFA donne par exemple 15 points pour 1 500 F CFA d’achats.
      </p>
      {(Object.keys(champs) as (keyof typeof champs)[]).map((k) => (
        <label key={k}>
          {champs[k]}
          <input
            name={k}
            defaultValue={valeurs[k]}
            type="number"
            step={1}
            required
            min={k === 'fcfaParPoint' ? 1 : 0}
            max={k === 'fcfaParPoint' ? 1000000 : 10000}
          />
        </label>
      ))}
      <button disabled={pending}>Enregistrer</button>
      <p role="status">{msg}</p>
    </form>
  );
}
