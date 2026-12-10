'use client';

import { useRouter } from '@/i18n/navigation';
import { useId, useEffect, useState } from 'react';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ResultatsRecherche, SuggestionRecherche } from '@/features/search/recherche';
import { Link } from '@/i18n/navigation';
import { liensEntete } from '@/features/navigation/liens';

function versSuggestion(suggestion: SuggestionRecherche) {
  return suggestion.type === 'produit'
    ? `/produit/${suggestion.produit.slug}`
    : `/je-cuisine/${suggestion.plat.slug}`;
}

function libelleSuggestion(
  suggestion: SuggestionRecherche,
  texte: (cle: string, valeurs: { nom: string }) => string,
) {
  return suggestion.type === 'produit'
    ? texte('suggestionProduit', { nom: suggestion.produit.name })
    : texte('suggestionPlat', { nom: suggestion.plat.name });
}

/** Champ de recherche avec suggestions instantanées et soumission accessible. */
export function ChampRecherche({ className }: { className?: string }) {
  const t = useTranslations('navigation');
  const tRecherche = useTranslations('recherche');
  const router = useRouter();
  const [valeur, setValeur] = useState('');
  const [suggestions, setSuggestions] = useState<SuggestionRecherche[]>([]);
  const [ouverte, setOuverte] = useState(false);
  const [indexActif, setIndexActif] = useState(-1);
  const [chargement, setChargement] = useState(false);
  const idChamp = useId();
  const idListe = `${idChamp}-suggestions`;

  useEffect(() => {
    const requete = valeur.trim();
    if (requete.length < 2) return;

    const controleur = new AbortController();
    const delai = window.setTimeout(async () => {
      try {
        const reponse = await fetch(`/api/recherche?q=${encodeURIComponent(requete)}`, {
          signal: controleur.signal,
          headers: { Accept: 'application/json' },
        });
        if (!reponse.ok) throw new Error('Suggestions indisponibles');
        const resultats = (await reponse.json()) as ResultatsRecherche;
        setSuggestions(
          resultats.etat === 'disponible'
            ? [
                ...resultats.produits.map((produit) => ({ type: 'produit' as const, produit })),
                ...resultats.plats.map((plat) => ({ type: 'plat' as const, plat })),
              ]
            : [],
        );
        setOuverte(true);
        setIndexActif(-1);
      } catch {
        if (!controleur.signal.aborted) {
          setSuggestions([]);
          setOuverte(false);
        }
      } finally {
        if (!controleur.signal.aborted) setChargement(false);
      }
    }, 180);

    return () => {
      window.clearTimeout(delai);
      controleur.abort();
    };
  }, [valeur]);

  function ouvrirRecherche() {
    const requete = valeur.trim();
    if (!requete) return;
    setOuverte(false);
    router.push(`${liensEntete.recherche}?q=${encodeURIComponent(requete)}`);
  }

  function gererClavier(evenement: React.KeyboardEvent<HTMLInputElement>) {
    if (evenement.key === 'Escape') {
      setOuverte(false);
      setIndexActif(-1);
    } else if (evenement.key === 'ArrowDown' && ouverte && suggestions.length > 0) {
      evenement.preventDefault();
      setIndexActif((index) => (index + 1) % suggestions.length);
    } else if (evenement.key === 'ArrowUp' && ouverte && suggestions.length > 0) {
      evenement.preventDefault();
      setIndexActif((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (evenement.key === 'Enter' && indexActif >= 0) {
      evenement.preventDefault();
      const suggestion = suggestions[indexActif];
      if (suggestion) router.push(versSuggestion(suggestion));
      setOuverte(false);
    }
  }

  function texteSuggestion(cle: string, valeurs: { nom: string }) {
    return tRecherche(cle, valeurs);
  }

  return (
    <form
      role="search"
      onSubmit={(evenement) => {
        evenement.preventDefault();
        ouvrirRecherche();
      }}
      onBlur={(evenement) => {
        if (!evenement.currentTarget.contains(evenement.relatedTarget)) setOuverte(false);
      }}
      className={`relative ${className ?? ''}`}
    >
      <label htmlFor={idChamp} className="sr-only">
        {t('rechercherLabel')}
      </label>
      <div className="flex items-center gap-2 rounded-pill border border-border bg-muted px-3 focus-within:border-primary">
        <Search aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        <input
          id={idChamp}
          name="q"
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={ouverte}
          aria-controls={idListe}
          aria-activedescendant={indexActif >= 0 ? `${idListe}-option-${indexActif}` : undefined}
          value={valeur}
          onChange={(evenement) => {
            const prochaineValeur = evenement.target.value;
            setValeur(prochaineValeur);
            if (prochaineValeur.trim().length < 2) {
              setSuggestions([]);
              setOuverte(false);
              setChargement(false);
            } else {
              setSuggestions([]);
              setOuverte(false);
              setChargement(true);
            }
          }}
          onKeyDown={gererClavier}
          placeholder={t('rechercherPlaceholder')}
          enterKeyHint="search"
          autoComplete="off"
          className="touch-48 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>

      {ouverte ? (
        <div className="absolute top-full right-0 left-0 z-50 mt-2 overflow-hidden rounded-card border border-border bg-background shadow-lg">
          {suggestions.length ? (
            <ul
              id={idListe}
              role="listbox"
              aria-label={tRecherche('suggestionsTitre')}
              className="m-0 list-none p-1"
            >
              {suggestions.map((suggestion, index) => {
                const nom =
                  suggestion.type === 'produit' ? suggestion.produit.name : suggestion.plat.name;
                return (
                  <li key={`${suggestion.type}-${nom}`}>
                    <Link
                      id={`${idListe}-option-${index}`}
                      role="option"
                      aria-selected={index === indexActif}
                      href={versSuggestion(suggestion)}
                      onMouseEnter={() => setIndexActif(index)}
                      className="flex min-h-12 items-center justify-between gap-3 rounded-card px-3 py-2 text-sm hover:bg-soft focus-visible:outline-2 focus-visible:outline-primary"
                    >
                      <span className="min-w-0 truncate font-semibold">{nom}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {libelleSuggestion(suggestion, texteSuggestion)}
                      </span>
                    </Link>
                  </li>
                );
              })}
              <li className="border-t border-border px-3 py-2">
                <button
                  type="submit"
                  className="min-h-10 font-semibold text-primary focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {tRecherche('voirTous')}
                </button>
              </li>
            </ul>
          ) : (
            <p id={idListe} role="status" className="px-4 py-3 text-sm text-muted-foreground">
              {chargement ? tRecherche('chargement') : tRecherche('aucuneSuggestion')}
            </p>
          )}
        </div>
      ) : null}
    </form>
  );
}
