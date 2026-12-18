'use client';
import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { modifierTarifs } from '@/features/admin/tarifs-action';
import { formatFcfa } from '@/lib/money';

type Produit = { id: string; name: string; price: number };
type Vente = {
  id: string;
  title: string;
  startsAt: Date;
  endsAt: Date;
  items: { productId: string; salePrice: number }[];
};
export function Tarifs({
  produits,
  vente,
  lot = false,
}: {
  produits: Produit[];
  vente?: Vente;
  lot?: boolean;
}) {
  const t = useTranslations('tarifs');
  const [attente, lancer] = useTransition();
  const [etat, setEtat] = useState<'ok' | 'erreur'>();
  const [ids, setIds] = useState<string[]>(vente?.items.map((i) => i.productId) ?? []);
  const [q, setQ] = useState('');
  const [ouvert, setOuvert] = useState(false);
  const champ = 'rounded-lg border bg-background p-2 min-w-0';
  return (
    <details
      className="my-4 rounded-card border p-4"
      onToggle={(e) => setOuvert(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">
        {t(lot ? 'lot' : vente ? 'modifier' : 'nouvelle')}
      </summary>
      {ouvert && (
        <form
          data-confirmer="Enregistrer ces données et appliquer les changements."
          className="mt-4 grid gap-3"
          onChange={() => setEtat(undefined)}
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            const lignes = produits.flatMap((p) => {
              const prix = Number(f.get(p.id));
              return f.get(p.id) && (!lot || prix !== p.price)
                ? [{ id: p.id, prix, ancien: p.price }]
                : [];
            });
            lancer(async () => {
              const ok = await modifierTarifs(
                lot
                  ? { type: 'lot', lignes }
                  : {
                      type: 'flash',
                      id: vente?.id,
                      titre: f.get('titre'),
                      debut: new Date(f.get('debut') + 'Z'),
                      fin: new Date(f.get('fin') + 'Z'),
                      lignes,
                    },
              );
              setEtat(ok ? 'ok' : 'erreur');
              if (ok && !lot && !vente) {
                form.reset();
                setIds([]);
                setQ('');
              }
            });
          }}
        >
          {!lot && (
            <div className="grid gap-2 lg:grid-cols-3">
              {(['titre', 'debut', 'fin'] as const).map((k, i) => (
                <label className="grid gap-1 text-sm" key={k}>
                  {t(k)}
                  <input
                    required
                    className={champ}
                    name={k}
                    type={i ? 'datetime-local' : 'text'}
                    defaultValue={
                      i
                        ? (i === 1 ? vente?.startsAt : vente?.endsAt)?.toISOString().slice(0, 16)
                        : vente?.title
                    }
                  />
                </label>
              ))}
            </div>
          )}
          <p className="text-sm">{t(lot ? 'aideLot' : 'aide')}</p>
          <input
            className={champ}
            type="search"
            placeholder="Rechercher un produit"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {!lot && (
            <p>
              {ids.length} produit(s) · Cochez les articles et indiquez leur prix réduit en F CFA.
            </p>
          )}
          <div className="max-h-80 overflow-y-auto">
            {produits.map((p) => (
              <div
                style={{
                  display: p.name.toLowerCase().includes(q.toLowerCase()) ? 'flex' : 'none',
                }}
                key={p.id}
                className="flex items-center justify-between gap-2 border-b py-2 text-sm"
              >
                <label className="flex items-center gap-2">
                  {!lot && (
                    <input
                      type="checkbox"
                      checked={ids.includes(p.id)}
                      onChange={(e) =>
                        setIds(e.target.checked ? [...ids, p.id] : ids.filter((id) => id !== p.id))
                      }
                    />
                  )}
                  {p.name} · {formatFcfa(p.price)}
                </label>
                <input
                  aria-label={'Prix de ' + p.name}
                  disabled={!lot && !ids.includes(p.id)}
                  required={!lot}
                  className={champ + ' w-28'}
                  type="number"
                  min={1}
                  max={lot ? 100000000 : p.price - 1}
                  name={p.id}
                  defaultValue={
                    lot ? p.price || '' : vente?.items.find((i) => i.productId === p.id)?.salePrice
                  }
                />
              </div>
            ))}
          </div>
          <button
            disabled={attente || (!lot && !ids.length)}
            className="rounded-xl bg-primary px-4 py-3 font-bold text-white disabled:opacity-50"
          >
            {t('valider')}
          </button>
          <p role="status">{etat && t(etat)}</p>
        </form>
      )}
    </details>
  );
}
