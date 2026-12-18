'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { affecterLivreur, changerStatutCommande } from '@/features/admin/commandes-action';
import { rembourserCommande } from '@/features/paiement/remboursement-action';

/**
 * Barre d'actions d'une commande (tâches 3.3 et 3.22).
 *
 * Les statuts proposés viennent du serveur, qui les a tirés de la machine à
 * états : ce composant n'en invente aucun. Le remboursement demande un motif —
 * il part dans le journal, et c'est lui qu'on relira six mois plus tard.
 */
export function ActionsCommande({
  orderId,
  permissions,
  statuts,
  libellesStatuts,
  livreurs,
  livreurActuel,
  remboursable,
}: {
  orderId: string;
  permissions?: string[];
  statuts: string[];
  libellesStatuts: Record<string, string>;
  livreurs: { id: string; nom: string }[];
  livreurActuel: string;
  remboursable: boolean;
}) {
  const t = useTranslations('admin.commande');
  const router = useRouter();
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');
  const [livreur, setLivreur] = useState(livreurActuel);
  const [motif, setMotif] = useState('');
  const [confirmeRemboursement, setConfirmeRemboursement] = useState(false);

  async function executer(action: () => Promise<{ success: boolean; reason?: string }>) {
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await action();
      setMessage(reponse.success ? t('fait') : t('echec', { raison: reponse.reason ?? '' }));
      if (reponse.success) router.refresh();
    } catch {
      setMessage(t('echec', { raison: 'erreur' }));
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div className="mt-5 rounded-card border border-border bg-background p-5">
      <h2 className="font-display text-lg font-bold">{t('actions')}</h2>

      {statuts.length > 0 && (!permissions || permissions.includes('statut')) ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {statuts.map((statut) => (
            <button
              data-confirmer=""
              key={statut}
              type="button"
              disabled={enCours}
              onClick={() => void executer(() => changerStatutCommande({ orderId, statut }))}
              className="touch-48 inline-flex items-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {libellesStatuts[statut] ?? statut}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">{t('aucuneTransition')}</p>
      )}

      {(!permissions || permissions.includes('affecter')) && (
        <div className="mt-5 border-t border-border pt-4">
          <label htmlFor="livreur" className="block text-sm font-semibold">
            {t('affecterLivreur')}
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            <select
              id="livreur"
              value={livreur}
              onChange={(event) => setLivreur(event.target.value)}
              className="touch-48 min-w-48 rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <option value="">{t('sansLivreur')}</option>
              {livreurs.map((candidat) => (
                <option key={candidat.id} value={candidat.id}>
                  {candidat.nom}
                </option>
              ))}
            </select>
            <button
              data-confirmer=""
              type="button"
              disabled={enCours}
              onClick={() => void executer(() => affecterLivreur({ orderId, courierId: livreur }))}
              className="touch-48 inline-flex items-center rounded-pill border border-border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {t('enregistrer')}
            </button>
          </div>
        </div>
      )}
      {remboursable && (!permissions || permissions.includes('rembourser')) ? (
        <div className="mt-5 border-t border-border pt-4">
          <label htmlFor="motif-remboursement" className="block text-sm font-semibold">
            {t('rembourser')}
          </label>
          <p className="mt-1 text-xs text-muted-foreground">{t('remboursementAvertissement')}</p>
          <input
            id="motif-remboursement"
            value={motif}
            onChange={(event) => setMotif(event.target.value.slice(0, 300))}
            placeholder={t('motifPlaceholder')}
            className="touch-48 mt-2 w-full rounded-pill border border-border bg-background px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          />
          {confirmeRemboursement ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                data-confirmer=""
                type="button"
                disabled={enCours || motif.trim().length < 3}
                onClick={() =>
                  void executer(() => rembourserCommande({ orderId, motif })).then(() =>
                    setConfirmeRemboursement(false),
                  )
                }
                className="touch-48 inline-flex items-center rounded-pill bg-primary px-5 font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
              >
                {enCours ? t('envoi') : t('confirmerRemboursement')}
              </button>
              <button
                type="button"
                disabled={enCours}
                onClick={() => setConfirmeRemboursement(false)}
                className="touch-48 inline-flex items-center rounded-pill border border-border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {t('renoncer')}
              </button>
            </div>
          ) : (
            <button
              data-confirmer=""
              type="button"
              disabled={motif.trim().length < 3}
              onClick={() => setConfirmeRemboursement(true)}
              className="touch-48 mt-3 inline-flex items-center rounded-pill border border-border px-5 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              {t('rembourser')}
            </button>
          )}
        </div>
      ) : (
        <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">
          {t('dejaRembourse')}
        </p>
      )}

      <p role="status" aria-live="polite" className="mt-4 text-sm font-semibold">
        {message}
      </p>
    </div>
  );
}
