'use client';

import { useState, type FormEvent } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { enregistrerPromo } from '@/features/admin/promotions-action';
import { normaliserCodePromo } from '@/features/promos/code';

/**
 * Création d'un code promo (tâche 3.9).
 *
 * Un seul type de réduction à la fois : choisir « pourcentage » vide le montant
 * fixe, et inversement. Le serveur refuserait les deux ensemble ; autant que le
 * formulaire le dise avant.
 */
export function FormulairePromo({ produits }: { produits: { id: string; name: string }[] }) {
  const t = useTranslations('admin.promotions');
  const router = useRouter();
  const [ids, setIds] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState<'pourcentage' | 'montant'>('pourcentage');
  const [code, setCode] = useState('');
  const [valeur, setValeur] = useState(10);
  const [minOrder, setMinOrder] = useState(0);
  const [maxUses, setMaxUses] = useState<number | null>(null);
  const [debut, setDebut] = useState('');
  const [fin, setFin] = useState('');
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await enregistrerPromo({
        code,
        productIds: ids,
        percentOff: type === 'pourcentage' ? valeur : null,
        amountOff: type === 'montant' ? valeur : null,
        minOrder,
        maxUses,
        tierOnly: null,
        userId: null,
        startsAt: new Date(debut).toISOString(),
        endsAt: new Date(fin).toISOString(),
        active: true,
      });
      if (reponse.success) {
        setMessage(t('cree'));
        setCode('');
        setIds([]);
        setQ('');
        router.refresh();
        return;
      }
      const connus = ['invalid', 'forbidden', 'code-pris', 'dates-incoherentes', 'client-inconnu'];
      setMessage(t(`erreurs.${connus.includes(reponse.reason) ? reponse.reason : 'erreur'}`));
    } catch {
      setMessage(t('erreurs.erreur'));
    } finally {
      setEnCours(false);
    }
  }

  const classeTexte =
    'touch-48 mt-1 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

  return (
    <form
      data-confirmer="Enregistrer ces données et appliquer les changements."
      onSubmit={(event) => void envoyer(event)}
      className="mt-6 max-w-3xl rounded-card border border-border bg-background p-5"
    >
      <fieldset className="mb-5">
        <legend className="font-bold">
          Produits concernés · {ids.length || 'Tout le catalogue'}
        </legend>
        <p className="text-sm">
          Sans sélection, le code s’applique à tout le panier. Le minimum et la remise portent sur
          les articles sélectionnés.
        </p>
        <input
          className={classeTexte}
          type="search"
          placeholder="Rechercher un produit"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="mt-3 grid max-h-52 gap-2 overflow-auto sm:grid-cols-2">
          {produits
            .filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
            .map((p) => (
              <label className="p-2 text-sm" key={p.id}>
                <input
                  type="checkbox"
                  checked={ids.includes(p.id)}
                  onChange={(e) =>
                    setIds(e.target.checked ? [...ids, p.id] : ids.filter((id) => id !== p.id))
                  }
                />{' '}
                {p.name}
              </label>
            ))}
        </div>
        <button type="button" className="text-sm underline" onClick={() => setIds([])}>
          Effacer la sélection
        </button>
      </fieldset>
      <h2 className="font-display text-lg font-bold">{t('nouveau')}</h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <p>
          <label htmlFor="promo-code" className="text-sm font-semibold">
            {t('code')}
          </label>
          <input
            id="promo-code"
            value={code}
            onChange={(event) => setCode(normaliserCodePromo(event.target.value))}
            required
            minLength={3}
            maxLength={32}
            className={`${classeTexte} uppercase`}
          />
        </p>
        <p>
          <label htmlFor="promo-type" className="text-sm font-semibold">
            {t('typeReduction')}
          </label>
          <select
            id="promo-type"
            value={type}
            onChange={(event) => setType(event.target.value as 'pourcentage' | 'montant')}
            className={classeTexte}
          >
            <option value="pourcentage">{t('typePourcentage')}</option>
            <option value="montant">{t('typeMontant')}</option>
          </select>
        </p>
        <p>
          <label htmlFor="promo-valeur" className="text-sm font-semibold">
            {type === 'pourcentage' ? t('valeurPourcentage') : t('valeurMontant')}
          </label>
          <input
            id="promo-valeur"
            type="number"
            min={type === 'pourcentage' ? 1 : 100}
            max={type === 'pourcentage' ? 90 : 1000000}
            step={1}
            value={valeur}
            onChange={(event) => setValeur(Math.trunc(Number(event.target.value) || 0))}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="promo-minimum" className="text-sm font-semibold">
            {t('minimumCommande')}
          </label>
          <input
            id="promo-minimum"
            type="number"
            min={0}
            step={1}
            value={minOrder}
            onChange={(event) =>
              setMinOrder(Math.max(0, Math.trunc(Number(event.target.value) || 0)))
            }
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="promo-max" className="text-sm font-semibold">
            {t('maxUtilisations')}
          </label>
          <input
            id="promo-max"
            type="number"
            min={1}
            step={1}
            value={maxUses ?? ''}
            onChange={(event) =>
              setMaxUses(
                event.target.value === '' ? null : Math.trunc(Number(event.target.value) || 1),
              )
            }
            placeholder={t('sansLimite')}
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="promo-debut" className="text-sm font-semibold">
            {t('debut')}
          </label>
          <input
            id="promo-debut"
            type="datetime-local"
            value={debut}
            onChange={(event) => setDebut(event.target.value)}
            required
            className={classeTexte}
          />
        </p>
        <p>
          <label htmlFor="promo-fin" className="text-sm font-semibold">
            {t('fin')}
          </label>
          <input
            id="promo-fin"
            type="datetime-local"
            value={fin}
            onChange={(event) => setFin(event.target.value)}
            required
            className={classeTexte}
          />
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours}
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-6 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
        >
          {enCours ? t('creation') : t('creer')}
        </button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {message}
        </p>
      </div>
    </form>
  );
}
