'use client';

import { useEffect, useState } from 'react';

import { useTranslations } from 'next-intl';

import { deuxChiffres, resteJusqua, type ResteRebours } from '@/features/accueil/rebours';

/**
 * Compte à rebours d'une vente flash.
 *
 * Accessibilité : les chiffres qui défilent sont `aria-hidden`. Une zone
 * `aria-live` qui change chaque seconde rendrait la page inécoutable ; le texte
 * lu est donc l'échéance en clair, calculée une seule fois côté serveur et
 * passée en `echeanceLue`.
 *
 * `suppressHydrationWarning` sur les nombres : le serveur rend le reste à son
 * instant, le navigateur au sien, et une seconde d'écart est normale — ce n'est
 * pas une divergence de rendu à corriger.
 */
export function CompteARebours({ finIso, echeanceLue }: { finIso: string; echeanceLue: string }) {
  const t = useTranslations('accueil');
  const [reste, setReste] = useState<ResteRebours>(() => resteJusqua(finIso));

  useEffect(() => {
    // Le premier tour d'horloge, une seconde après l'hydratation, recale
    // l'affichage sur l'heure du navigateur. Inutile de le forcer avant : un
    // décalage d'une seconde sur un rebours ne se voit pas.
    const horloge = window.setInterval(() => {
      const prochain = resteJusqua(finIso);
      setReste(prochain);
      if (prochain.termine) window.clearInterval(horloge);
    }, 1000);

    return () => window.clearInterval(horloge);
  }, [finIso]);

  if (reste.termine) {
    return <p className="text-sm font-semibold">{t('venteFlashTerminee')}</p>;
  }

  return (
    <div className="flex items-center gap-2">
      <span className="sr-only">{t('venteFlashFin', { echeance: echeanceLue })}</span>

      <span aria-hidden="true" className="flex items-center gap-1.5">
        {reste.jours > 0 ? (
          <Segment valeur={reste.jours} libelle={t('reboursJours')} />
        ) : null}
        <Segment valeur={reste.heures} libelle={t('reboursHeures')} />
        <Segment valeur={reste.minutes} libelle={t('reboursMinutes')} />
        <Segment valeur={reste.secondes} libelle={t('reboursSecondes')} />
      </span>
    </div>
  );
}

function Segment({ valeur, libelle }: { valeur: number; libelle: string }) {
  return (
    <span className="flex min-w-11 flex-col items-center rounded-xl bg-white/20 px-2 py-1 leading-none">
      <span suppressHydrationWarning className="font-display text-lg font-extrabold">
        {deuxChiffres(valeur)}
      </span>
      <span className="text-[10px] font-semibold uppercase opacity-90">{libelle}</span>
    </span>
  );
}
