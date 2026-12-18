'use client';
import { useEffect, useRef, useState } from 'react';
import { ShieldQuestion } from 'lucide-react';
export function Confirmations() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [texte, setTexte] = useState('');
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
      e.preventDefault();
      e.stopImmediatePropagation();
      const submit = e instanceof SubmitEvent ? e.submitter : null;
      setTexte(
        bouton?.dataset.confirmer ||
          form?.dataset.confirmer ||
          bouton?.textContent?.trim() ||
          'Enregistrer les modifications',
      );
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
  }, []);
  return (
    <dialog
      className="event p-6"
      ref={dialog}
      aria-labelledby="confirmation-titre"
      onCancel={() => {
        reprise.current = null;
      }}
    >
      <ShieldQuestion className="pageIcon text-3xl" aria-hidden />
      <h2 className="mt-4 font-display text-2xl font-bold" id="confirmation-titre">
        Confirmer cette action ?
      </h2>
      <p className="my-4 text-muted-foreground">{texte}</p>
      <div className="flex flex-wrap justify-end gap-3">
        <button
          className="rounded-pill border px-5 py-3"
          onClick={() => {
            reprise.current = null;
            dialog.current?.close();
          }}
        >
          Annuler
        </button>
        <button
          className="rounded-pill bg-primary px-5 py-3 font-bold text-primary-foreground"
          onClick={() => {
            const fn = reprise.current;
            reprise.current = null;
            dialog.current?.close();
            fn?.();
          }}
        >
          Confirmer
        </button>
      </div>
    </dialog>
  );
}
