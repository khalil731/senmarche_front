'use client';

import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { liensEntete } from '@/features/navigation/liens';

/**
 * Recherche de l'en-tête.
 *
 * Ici c'est un formulaire simple qui envoie vers `/recherche?q=…` : la
 * recherche instantanée tolérante aux fautes et les synonymes wolof arrivent
 * en tâche 1.7. En soumettant par `GET` via le routeur, le champ fonctionne
 * déjà au clavier et à la touche « Entrée » du clavier virtuel Android.
 */
export function ChampRecherche({ className }: { className?: string }) {
  const t = useTranslations('navigation');
  const router = useRouter();
  const [valeur, setValeur] = useState('');
  const idChamp = useId();

  function soumettre(evenement: React.FormEvent) {
    evenement.preventDefault();
    const requete = valeur.trim();
    if (!requete) return;
    router.push(`${liensEntete.recherche}?q=${encodeURIComponent(requete)}`);
  }

  return (
    <form role="search" onSubmit={soumettre} className={className}>
      <label htmlFor={idChamp} className="sr-only">
        {t('rechercherLabel')}
      </label>
      <div className="flex items-center gap-2 rounded-pill border border-border bg-muted px-3 focus-within:border-primary">
        <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <input
          id={idChamp}
          name="q"
          type="search"
          value={valeur}
          onChange={(evenement) => setValeur(evenement.target.value)}
          placeholder={t('rechercherPlaceholder')}
          enterKeyHint="search"
          autoComplete="off"
          className="touch-48 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>
    </form>
  );
}
