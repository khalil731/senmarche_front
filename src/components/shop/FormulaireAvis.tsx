'use client';

import { useState, type FormEvent } from 'react';

import { useRouter } from '@/i18n/navigation';
import { Send, Star } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { deposerAvis } from '@/features/catalog/avis-action';
import { LONGUEUR_MAX_COMMENTAIRE, NOTE_MAX } from '@/features/catalog/avis';

/**
 * Dépôt d'un avis sur un produit reçu (tâche 1.5).
 *
 * Les étoiles sont de **vrais boutons radio** : c'est la seule façon d'avoir la
 * navigation au clavier (flèches), l'annonce « 3 sur 5 » par un lecteur d'écran
 * et un champ obligatoire natif, sans réécrire un composant. L'étoile n'est que
 * la peinture par-dessus (règle n° 7 : toute action porte une icône *et* un
 * texte — ici le texte est dans le label, lu même quand l'image ne l'est pas).
 */
export function FormulaireAvis({
  produitId,
  noteInitiale,
  commentaireInitial,
  modification,
}: {
  produitId: string;
  noteInitiale: number | null;
  commentaireInitial: string | null;
  modification: boolean;
}) {
  const t = useTranslations('produit');
  const router = useRouter();
  const [note, setNote] = useState(noteInitiale);
  const [commentaire, setCommentaire] = useState(commentaireInitial ?? '');
  const [enCours, setEnCours] = useState(false);
  const [etat, setEtat] = useState<'repos' | 'envoye' | 'erreur'>('repos');

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (note === null) return;
    setEnCours(true);
    setEtat('repos');
    try {
      const resultat = await deposerAvis({
        productId: produitId,
        rating: note,
        comment: commentaire,
      });
      if (!resultat.success) {
        setEtat('erreur');
        return;
      }
      setEtat('envoye');
      router.refresh();
    } catch {
      setEtat('erreur');
    } finally {
      setEnCours(false);
    }
  }

  const restant = LONGUEUR_MAX_COMMENTAIRE - commentaire.length;

  return (
    <form
      onSubmit={(event) => void envoyer(event)}
      className="mt-6 rounded-card border border-border bg-background p-5 sm:p-6"
    >
      <h3 className="font-display text-lg font-bold">
        {modification ? t('avisTitreModifier') : t('avisTitreNouveau')}
      </h3>

      <fieldset className="mt-4">
        <legend className="text-sm font-semibold">{t('avisNoteLegende')}</legend>
        <div className="mt-2 flex flex-wrap gap-1">
          {Array.from({ length: NOTE_MAX }, (_, index) => {
            const valeur = index + 1;
            const choisie = note !== null && valeur <= note;
            return (
              <label
                key={valeur}
                className="touch-48 inline-flex cursor-pointer items-center justify-center rounded-pill px-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary"
              >
                <input
                  type="radio"
                  name="note"
                  value={valeur}
                  checked={note === valeur}
                  onChange={() => setNote(valeur)}
                  required
                  className="sr-only"
                />
                <span className="sr-only">{t('noteSurCinq', { note: valeur })}</span>
                <Star
                  aria-hidden
                  className={choisie ? 'size-8 text-piment' : 'size-8 text-muted-foreground'}
                  fill={choisie ? 'currentColor' : 'none'}
                />
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4">
        <label htmlFor="avis-commentaire" className="text-sm font-semibold">
          {t('avisCommentaireLabel')}
        </label>
        <textarea
          id="avis-commentaire"
          name="commentaire"
          value={commentaire}
          onChange={(event) =>
            setCommentaire(event.target.value.slice(0, LONGUEUR_MAX_COMMENTAIRE))
          }
          maxLength={LONGUEUR_MAX_COMMENTAIRE}
          rows={4}
          aria-describedby="avis-commentaire-aide"
          className="mt-2 w-full rounded-card border border-border bg-background p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <p id="avis-commentaire-aide" className="mt-1 text-xs text-muted-foreground">
          {t('avisCommentaireAide', { restant })}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enCours || note === null}
          className="touch-48 inline-flex items-center gap-2 rounded-pill bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Send aria-hidden className="size-5" />
          {enCours ? t('avisEnvoiEnCours') : t('avisEnvoyer')}
        </button>
        <p role="status" aria-live="polite" className="text-sm">
          {etat === 'envoye' ? (
            <span className="font-semibold text-primary">{t('avisMerci')}</span>
          ) : null}
          {etat === 'erreur' ? <span className="font-semibold">{t('avisErreur')}</span> : null}
        </p>
      </div>
    </form>
  );
}
