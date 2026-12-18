'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { Link, useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';

import { synchroniserPanier } from '@/features/panier/actions';
import { creerSessionOrangeMoney, creerSessionWave } from '@/features/paiement/actions';
import { payerEnDemo } from '@/features/paiement/demo';
import { nombreArticles, totalLignes, type LignePanier } from '@/features/panier/lignes';
import { usePanier, usePanierPret } from '@/features/panier/store';
import { pointsMaximumUtilisables, reductionPourPoints } from '@/features/fidelite/bareme';
import { normaliserCodePromo } from '@/features/promos/code';
import { formatFcfa } from '@/lib/money';

type AdresseLivraison = {
  id: string;
  label: string;
  district: string;
  regionName: string;
  zoneName: string | null;
  fee: number | null;
  minOrder: number | null;
};

export function PanierClient({
  adresses,
  compteId,
  soldePoints = 0,
  paiementDemo = false,
}: {
  adresses: AdresseLivraison[];
  compteId: string | null;
  /** Préproduction : propose le paiement de démonstration (PAIEMENT_DEMO=1). */
  paiementDemo?: boolean;
  /** Solde Teranga Points du compte, lu côté serveur (tâche 3.7). */
  soldePoints?: number;
}) {
  const t = useTranslations('panier');
  const router = useRouter();
  const lignes = usePanier((etat) => etat.lignes);
  const definirQuantite = usePanier((etat) => etat.definirQuantite);
  const retirer = usePanier((etat) => etat.retirer);
  const vider = usePanier((etat) => etat.vider);
  const pret = usePanierPret();
  const [synchronisee, setSynchronisee] = useState(!compteId);
  const [indisponible, setIndisponible] = useState(false);
  const [adresseId, setAdresseId] = useState(adresses[0]?.id ?? '');
  const [creneau, setCreneau] = useState('midi');
  const [moyenPaiement, setMoyenPaiement] = useState<'WAVE' | 'ORANGE_MONEY' | 'DEMO'>(
    paiementDemo ? 'DEMO' : 'WAVE',
  );
  const moyens = paiementDemo
    ? (['DEMO', 'WAVE', 'ORANGE_MONEY'] as const)
    : (['WAVE', 'ORANGE_MONEY'] as const);
  const [utiliserPoints, setUtiliserPoints] = useState(false);
  const [codePromo, setCodePromo] = useState('');
  const [paiementEnCours, setPaiementEnCours] = useState(false);
  const [erreurPaiement, setErreurPaiement] = useState<string | null>(null);
  const dernierEnvoi = useRef('');
  const premiereSyncLancee = useRef(false);
  const lignesAvantSync = useRef<LignePanier[] | null>(null);
  const total = useMemo(() => totalLignes(lignes), [lignes]);
  const adresse = adresses.find((item) => item.id === adresseId);
  const seuil = adresse?.minOrder ?? null;
  const frais = adresse?.fee ?? null;
  const reste = seuil === null ? null : Math.max(0, seuil - total);
  // Plafond calculé avec la même règle que le serveur : le bouton ne propose
  // jamais une réduction que l'action refuserait (règle n° 11).
  const pointsUtilisables = pointsMaximumUtilisables(soldePoints, total, frais ?? 0);
  const pointsDemandes = utiliserPoints ? pointsUtilisables : 0;
  const reductionPoints = reductionPourPoints(pointsDemandes);
  const paiementBloque =
    paiementEnCours || !synchronisee || !compteId || !adresseId || frais === null || reste !== 0;

  async function demarrerPaiement() {
    if (paiementBloque) return;
    setPaiementEnCours(true);
    setErreurPaiement(null);
    try {
      if (moyenPaiement === 'DEMO') {
        const demo = await payerEnDemo(adresseId, creneau, {
          points: pointsDemandes,
          sousTotal: total,
          codePromo: codePromo || undefined,
        });
        if (demo.ok) {
          vider();
          router.push(`/commande/${encodeURIComponent(demo.numero)}`);
          return;
        }
        setErreurPaiement(demo.reason);
        return;
      }
      const resultat =
        moyenPaiement === 'WAVE'
          ? await creerSessionWave(adresseId, creneau, {
              points: pointsDemandes,
              sousTotal: total,
              codePromo: codePromo || undefined,
            })
          : await creerSessionOrangeMoney(adresseId, creneau, {
              points: pointsDemandes,
              sousTotal: total,
              codePromo: codePromo || undefined,
            });
      if (resultat.ok) {
        window.location.assign(resultat.checkoutUrl);
        return;
      }
      setErreurPaiement(resultat.reason);
    } catch {
      setErreurPaiement('indisponible');
    } finally {
      setPaiementEnCours(false);
    }
  }

  useEffect(() => {
    if (!compteId || !pret || synchronisee || premiereSyncLancee.current) return;
    premiereSyncLancee.current = true;
    lignesAvantSync.current = usePanier.getState().lignes;
    const cleCompte = `sen-marche:panier-synchronise:${compteId}`;
    const fusionner = window.localStorage.getItem(cleCompte) !== 'oui';
    void synchroniserPanier(
      (lignesAvantSync.current ?? []).map(({ produitId, quantite }) => ({ produitId, quantite })),
      fusionner,
    )
      .then((canonique) => {
        if (canonique) {
          const cleDemandee = JSON.stringify(
            (lignesAvantSync.current ?? []).map(({ produitId, quantite }) => [produitId, quantite]),
          );
          const cleActuelle = JSON.stringify(
            usePanier.getState().lignes.map(({ produitId, quantite }) => [produitId, quantite]),
          );
          if (cleDemandee === cleActuelle) {
            usePanier.setState({ lignes: canonique });
            dernierEnvoi.current = JSON.stringify(
              canonique.map(({ produitId, quantite }) => [produitId, quantite]),
            );
          }
          window.localStorage.setItem(cleCompte, 'oui');
          setIndisponible(false);
        } else setIndisponible(true);
        setSynchronisee(true);
      })
      .catch(() => {
        setIndisponible(true);
        setSynchronisee(true);
      });
  }, [compteId, pret, synchronisee]);

  useEffect(() => {
    if (!compteId || !synchronisee) return;
    const cle = JSON.stringify(lignes.map(({ produitId, quantite }) => [produitId, quantite]));
    if (cle === dernierEnvoi.current) return;
    const timer = window.setTimeout(() => {
      void synchroniserPanier(lignes.map(({ produitId, quantite }) => ({ produitId, quantite })))
        .then((canonique) => {
          const cleActuelle = JSON.stringify(
            usePanier.getState().lignes.map(({ produitId, quantite }) => [produitId, quantite]),
          );
          if (canonique && cleActuelle === cle) {
            dernierEnvoi.current = JSON.stringify(
              canonique.map(({ produitId, quantite }) => [produitId, quantite]),
            );
            usePanier.setState({ lignes: canonique });
            setIndisponible(false);
          } else if (!canonique) setIndisponible(true);
        })
        .catch(() => setIndisponible(true));
    }, 350);
    return () => window.clearTimeout(timer);
  }, [compteId, synchronisee, lignes]);

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-14">
      <h1 className="font-display text-3xl font-extrabold">{t('titre')}</h1>
      <p className="mt-2 text-muted-foreground">
        {t('nombre', { nombre: nombreArticles(lignes) })}
      </p>
      {indisponible ? (
        <p role="status" className="mt-4 rounded-card bg-soft p-4">
          {t('syncErreur')}
        </p>
      ) : null}
      {!pret ? (
        <p className="mt-8 text-muted-foreground">{t('chargement')}</p>
      ) : lignes.length === 0 ? (
        <div className="mt-8 rounded-card border border-dashed border-border p-8 text-center">
          <p>{t('vide')}</p>
          <Link
            href="/marche"
            className="touch-48 mt-4 inline-flex items-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground"
          >
            {t('continuer')}
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
          <div>
            <ul className="divide-y divide-border rounded-card border border-border">
              {lignes.map((ligne) => (
                <Ligne
                  key={ligne.produitId}
                  ligne={ligne}
                  onQuantite={definirQuantite}
                  onRetirer={retirer}
                />
              ))}
            </ul>
            <button
              type="button"
              onClick={vider}
              className="touch-48 mt-3 rounded-pill px-4 text-sm font-semibold text-piment focus-visible:outline-2 focus-visible:outline-piment"
            >
              {t('vider')}
            </button>
          </div>
          <aside className="h-fit rounded-card border border-border bg-background p-5">
            <h2 className="font-display text-xl font-bold">{t('resume')}</h2>
            <p className="mt-4 flex justify-between gap-3">
              <span>{t('sousTotal')}</span>
              <strong>{formatFcfa(total)}</strong>
            </p>
            {compteId ? (
              adresses.length ? (
                <label className="mt-5 block text-sm font-semibold">
                  <span className="mb-2 block">{t('adresse')}</span>
                  <select
                    value={adresseId}
                    onChange={(event) => setAdresseId(event.target.value)}
                    className="touch-48 w-full rounded-pill border border-border bg-background px-3"
                  >
                    {adresses.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.label} · {item.district}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p className="mt-4 text-sm">
                  {t('aucuneAdresse')}{' '}
                  <Link href="/compte?suite=panier#adresses" className="font-semibold text-primary underline">
                    {t('gererAdresses')}
                  </Link>
                </p>
              )
            ) : (
              <p className="mt-4 text-sm">
                {t('connexionAdresse')}{' '}
                <Link href="/connexion?suite=/panier" className="font-semibold text-primary underline">
                  {t('seConnecter')}
                </Link>
              </p>
            )}
            <p className="mt-4 flex justify-between gap-3">
              <span>{t('livraison')}</span>
              <strong>{frais === null ? t('aDeterminer') : formatFcfa(frais)}</strong>
            </p>
            {adresse?.zoneName ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {t('zone', { zone: adresse.zoneName })}
              </p>
            ) : null}
            {seuil !== null && seuil > 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">
                {reste === 0
                  ? t('minimumAtteint')
                  : t('resteMinimum', {
                      montant: formatFcfa(reste ?? 0),
                      minimum: formatFcfa(seuil),
                    })}
              </p>
            ) : null}
            <label className="mt-5 block text-sm font-semibold">
              <span className="mb-2 block">{t('creneau')}</span>
              <select
                value={creneau}
                onChange={(event) => setCreneau(event.target.value)}
                className="touch-48 w-full rounded-pill border border-border bg-background px-3"
              >
                {['matin', 'midi', 'soir'].map((item) => (
                  <option key={item} value={item}>
                    {t(`creneaux.${item}`)}
                  </option>
                ))}
              </select>
            </label>
            {compteId && pointsUtilisables > 0 ? (
              <label className="mt-5 flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={utiliserPoints}
                  onChange={(event) => setUtiliserPoints(event.target.checked)}
                  className="mt-1 size-5 accent-primary"
                />
                <span>
                  {t('utiliserPoints', {
                    points: pointsUtilisables,
                    reduction: formatFcfa(reductionPourPoints(pointsUtilisables)),
                  })}
                </span>
              </label>
            ) : null}

            {compteId ? (
              <label className="mt-5 block text-sm font-semibold">
                <span className="mb-2 block">{t('codePromo')}</span>
                <input
                  value={codePromo}
                  onChange={(event) => setCodePromo(normaliserCodePromo(event.target.value))}
                  placeholder={t('codePromoPlaceholder')}
                  className="touch-48 w-full rounded-pill border border-border bg-background px-3 uppercase"
                />
              </label>
            ) : null}

            {reductionPoints > 0 ? (
              <p className="mt-4 flex justify-between gap-3 text-sm">
                <span>{t('reductionPoints')}</span>
                <strong>−{formatFcfa(reductionPoints)}</strong>
              </p>
            ) : null}

            <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-semibold">{t('moyenPaiement')}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {moyens.map((moyen) => (
                  <label
                    key={moyen}
                    className="flex min-h-12 cursor-pointer items-center gap-3 rounded-card border border-border px-3 text-sm font-semibold focus-within:outline-2 focus-within:outline-primary"
                  >
                    <input
                      type="radio"
                      name="moyen-paiement"
                      value={moyen}
                      checked={moyenPaiement === moyen}
                      onChange={() => setMoyenPaiement(moyen)}
                      className="size-5 accent-primary"
                    />
                    {t(`moyens.${moyen}`)}
                  </label>
                ))}
              </div>
            </fieldset>
            {moyenPaiement === 'DEMO' ? (
              <p className="mt-3 rounded-card border border-dashed border-secondary bg-soft p-3 text-sm">
                {t('demoInfo')}
              </p>
            ) : null}
            <p className="mt-5 flex justify-between border-t border-border pt-4 text-lg">
              <span>{t('totalIndicatif')}</span>
              <strong>{formatFcfa(total + (frais ?? 0))}</strong>
            </p>
            {erreurPaiement ? (
              <p role="alert" className="mt-4 rounded-card bg-soft p-3 text-sm text-piment">
                {t(`erreurs.${erreurPaiement}`)}
              </p>
            ) : null}
            <button
              type="button"
              disabled={paiementBloque}
              onClick={() => void demarrerPaiement()}
              className="touch-48 mt-5 w-full rounded-pill bg-primary px-4 font-bold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {paiementEnCours
                ? t('paiementEnCours')
                : t('payerAvec', { moyen: t(`moyens.${moyenPaiement}`) })}
            </button>
            <p className="mt-2 text-xs text-muted-foreground">{t('prixConfirme')}</p>
          </aside>
        </div>
      )}
    </section>
  );
}

function Ligne({
  ligne,
  onQuantite,
  onRetirer,
}: {
  ligne: LignePanier;
  onQuantite: (id: string, quantite: number) => void;
  onRetirer: (id: string) => void;
}) {
  const t = useTranslations('panier');
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 p-4">
      <div className="min-w-0 flex-1">
        <Link
          href={`/produit/${ligne.slug}`}
          className="font-semibold underline-offset-4 hover:underline"
        >
          {ligne.nom}
        </Link>
        <p className="mt-1 text-sm text-muted-foreground">
          {formatFcfa(ligne.prixUnitaire)} · {ligne.unite}
        </p>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={t('diminuer', { nom: ligne.nom })}
          onClick={() => onQuantite(ligne.produitId, ligne.quantite - 1)}
          className="touch-48 size-12 rounded-full border border-border text-xl"
        >
          −
        </button>
        <span aria-live="polite" className="min-w-8 text-center font-bold tabular-nums">
          {ligne.quantite}
        </span>
        <button
          type="button"
          aria-label={t('augmenter', { nom: ligne.nom })}
          onClick={() => onQuantite(ligne.produitId, ligne.quantite + 1)}
          className="touch-48 size-12 rounded-full border border-border text-xl"
        >
          +
        </button>
        <strong className="ml-2 min-w-24 text-right tabular-nums">
          {formatFcfa(ligne.prixUnitaire * ligne.quantite)}
        </strong>
      </div>
      <button
        type="button"
        onClick={() => onRetirer(ligne.produitId)}
        className="touch-48 rounded-pill px-3 text-sm text-piment"
      >
        {t('retirer')}
      </button>
    </li>
  );
}
