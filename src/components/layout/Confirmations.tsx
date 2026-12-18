'use client';

import { useEffect, useRef, useState } from 'react';

import { LogOut, ShieldQuestion } from 'lucide-react';
import { useTranslations } from 'next-intl';

type Demande = { titre: string; texte: string; bouton: string; danger: boolean };

/**
 * Fenêtre de confirmation commune à toute l'application.
 *
 * Tout bouton `data-confirmer="Texte"` (ou formulaire portant l'attribut)
 * passe par elle avant d'agir. Attributs facultatifs :
 * `data-confirmer-titre`, `data-confirmer-bouton`, `data-danger`.
 * Une fois confirmé, le clic ou l'envoi d'origine est rejoué tel quel.
 */
export function Confirmations() {
  const t = useTranslations('confirmation');
  const dialog = useRef<HTMLDialogElement>(null);
  const [demande, setDemande] = useState<Demande | null>(null);
  const reprise = useRef<(() => void) | null>(null);

  useEffect(() => {
    let valide = false;
    function ouvrir(e: Event) {
      if (valide || !(e.target instanceof Element)) return;
      const bouton =
        e.type === 'click' ? e.target.closest<HTMLButtonElement>('button[data-confirmer]') : null;
      const form =
        e.type === 'submit' &&
        e.target instanceof HTMLFormElement &&
        e.target.matches('[data-confirmer]')
          ? e.target
          : null;
      if (!bouton && !form) return;
      if (bouton?.disabled) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const submit = e instanceof SubmitEvent ? e.submitter : null;
      const source = (bouton ?? form) as HTMLElement;
      // Sans texte dédié, on reprend le libellé du bouton : « Enregistrer ? »
      // puis un bouton « Enregistrer », plus clair qu'un « Confirmer » générique.
      const libelle = (bouton?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
      setDemande({
        titre: source.dataset.confirmerTitre || (libelle ? t('titreAction', { action: libelle }) : t('titre')),
        texte: source.dataset.confirmer || t('defaut'),
        bouton: source.dataset.confirmerBouton || libelle || t('confirmer'),
        danger: source.hasAttribute('data-danger'),
      });
      reprise.current = () => {
        valide = true;
        try {
          if (bouton?.isConnected) bouton.click();
          else if (form?.isConnected) form.requestSubmit(submit);
        } finally {
          valide = false;
        }
      };
      dialog.current?.showModal();
    }
    document.addEventListener('click', ouvrir, true);
    document.addEventListener('submit', ouvrir, true);
    return () => {
      document.removeEventListener('click', ouvrir, true);
      document.removeEventListener('submit', ouvrir, true);
    };
  }, [t]);

  const Icone = demande?.danger ? LogOut : ShieldQuestion;

  return (
    <dialog
      className="event p-6"
      ref={dialog}
      aria-labelledby="confirmation-titre"
      aria-describedby="confirmation-texte"
      onCancel={() => {
        reprise.current = null;
      }}
      onClick={(e) => {
        // Un clic sur le voile (hors de la fenêtre) vaut « Annuler ».
        if (e.target === dialog.current) {
          reprise.current = null;
          dialog.current?.close();
        }
      }}
    >
      <span className="confirmation-icone" {...(demande?.danger ? { 'data-danger': '' } : {})}>
        <Icone aria-hidden className="size-8" />
      </span>
      <h2 className="mt-4 font-display text-2xl font-bold" id="confirmation-titre">
        {demande?.titre}
      </h2>
      <p id="confirmation-texte" className="my-4 text-muted-foreground">
        {demande?.texte}
      </p>
      <div className="flex flex-col-reverse gap-3 min-[400px]:flex-row min-[400px]:justify-end">
        <button
          type="button"
          className="touch-48 rounded-pill border border-border px-5 font-semibold"
          onClick={() => {
            reprise.current = null;
            dialog.current?.close();
          }}
        >
          {t('annuler')}
        </button>
        <button
          type="button"
          autoFocus
          className={`touch-48 rounded-pill px-5 font-bold text-white ${demande?.danger ? 'bg-piment' : 'bg-primary'}`}
          onClick={() => {
            const fn = reprise.current;
            reprise.current = null;
            dialog.current?.close();
            fn?.();
          }}
        >
          {demande?.bouton}
        </button>
      </div>
    </dialog>
  );
}
