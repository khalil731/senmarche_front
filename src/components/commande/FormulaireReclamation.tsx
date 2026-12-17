'use client';

import { useEffect, useState, type FormEvent } from 'react';

import { useRouter } from 'next/navigation';

import { useTranslations } from 'next-intl';

import { ChampsPhotos } from '@/components/media/ChampsPhotos';
import {
  LONGUEUR_MAX_COMMENTAIRE,
  MOTIFS_RECLAMATION,
} from '@/features/commandes/reclamation';
import { deposerReclamation } from '@/features/commandes/reclamation-action';
import { PHOTOS_MAX_PAR_RECLAMATION } from '@/features/media/image';

/**
 * Réclamation dans les trente minutes (tâche 3.21, décision 3.6).
 *
 * Le compte à rebours vient du serveur ; le serveur le recalcule à la
 * réception, donc un onglet laissé ouvert ne rallonge pas le délai.
 *
 * Les photos partent **avant** le formulaire : chacune est envoyée dès qu'elle
 * est prise, et le formulaire ne transporte que des adresses. C'est ce qui
 * permet de photographier, de regarder le résultat et d'en retirer une sans
 * perdre le reste de la saisie — et, sur une connexion mobile, de ne pas jouer
 * trois mégaoctets sur un seul envoi qui échoue en bloc.
 *
 * Une photo envoyée puis abandonnée n'est référencée par personne : le ménage
 * quotidien des images orphelines l'efface après vingt-quatre heures.
 */
export function FormulaireReclamation({
  orderId,
  secondesRestantes,
}: {
  orderId: string;
  secondesRestantes: number;
}) {
  const t = useTranslations('reclamation');
  const router = useRouter();
  const [restant, setRestant] = useState(secondesRestantes);
  const [kind, setKind] = useState<(typeof MOTIFS_RECLAMATION)[number]>('MANQUANT');
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState('');
  const [deposee, setDeposee] = useState(false);

  useEffect(() => {
    if (restant <= 0) return;
    const minuteur = window.setInterval(() => setRestant((valeur) => Math.max(0, valeur - 1)), 1000);
    return () => window.clearInterval(minuteur);
  }, [restant]);

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEnCours(true);
    setMessage('');
    try {
      const reponse = await deposerReclamation({ orderId, kind, comment, photos });
      if (reponse.success) {
        setDeposee(true);
        setMessage(t('deposee'));
        router.refresh();
        return;
      }
      setMessage(t(`erreurs.${reponse.reason}`));
    } catch {
      setMessage(t('erreurs.invalid'));
    } finally {
      setEnCours(false);
    }
  }

  if (deposee) {
    return (
      <p role="status" className="mt-6 rounded-card border border-border bg-soft p-4 text-sm">
        {t('deposee')}
      </p>
    );
  }

  const minutes = Math.floor(restant / 60);
  const secondes = restant % 60;

  return (
    <form
      onSubmit={(event) => void envoyer(event)}
      className="mt-6 rounded-card border border-border bg-background p-5"
    >
      <h2 className="font-display text-lg font-bold">{t('titre')}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{t('introduction')}</p>
      <p className="mt-2 text-sm font-semibold tabular-nums">
        {t('tempsRestant', { minutes, secondes: String(secondes).padStart(2, '0') })}
      </p>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">{t('motif')}</legend>
        <div className="mt-2 space-y-2">
          {MOTIFS_RECLAMATION.map((valeur) => (
            <label key={valeur} className="flex items-center gap-3 text-sm">
              <input
                type="radio"
                name="motif-reclamation"
                value={valeur}
                checked={kind === valeur}
                onChange={() => setKind(valeur)}
                className="size-5 accent-primary"
              />
              {t(`motifs.${valeur}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <p className="mt-4">
        <label htmlFor="reclamation-commentaire" className="text-sm font-semibold">
          {t('commentaire')}
        </label>
        <textarea
          id="reclamation-commentaire"
          value={comment}
          onChange={(event) => setComment(event.target.value.slice(0, LONGUEUR_MAX_COMMENTAIRE))}
          required
          minLength={10}
          rows={4}
          className="mt-1 w-full rounded-card border border-border bg-background p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <span className="text-xs text-muted-foreground">
          {t('restantCaracteres', { nombre: LONGUEUR_MAX_COMMENTAIRE - comment.length })}
        </span>
      </p>

      <div className="mt-4 rounded-card bg-soft p-3">
        <ChampsPhotos
          valeurs={photos}
          onChange={setPhotos}
          max={PHOTOS_MAX_PAR_RECLAMATION}
          variante="reclamation"
          envoi={{ usage: 'reclamation', orderId }}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours || restant <= 0 || comment.trim().length < 10}
          className="touch-48 inline-flex items-center rounded-pill bg-primary px-6 font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {enCours ? t('envoi') : t('envoyer')}
        </button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {message}
        </p>
      </div>
    </form>
  );
}
