import { Suspense } from 'react';

import { getTranslations } from 'next-intl/server';

import { BandeauDefilant } from '@/components/accueil/BandeauDefilant';
import { BlocJeCuisine } from '@/components/accueil/BlocJeCuisine';
import { BlocPartenaires } from '@/components/accueil/BlocPartenaires';
import {
  BlocPlatsPopulaires,
  SquelettePlatsPopulaires,
} from '@/components/accueil/BlocPlatsPopulaires';
import {
  BlocProduitsDuMoment,
  SqueletteProduitsDuMoment,
} from '@/components/accueil/BlocProduitsDuMoment';
import { BlocRayons } from '@/components/accueil/BlocRayons';
import { ChiffresCles } from '@/components/accueil/ChiffresCles';
import { CommentCaMarche } from '@/components/accueil/CommentCaMarche';
import { FaqAccueil } from '@/components/accueil/FaqAccueil';
import { HeroAccueil } from '@/components/accueil/HeroAccueil';
import { NosEngagements } from '@/components/accueil/NosEngagements';
import { SectionAccueil } from '@/components/accueil/SectionAccueil';
import { SelecteurUnivers } from '@/components/accueil/SelecteurUnivers';
import { TerangaEtLivraison } from '@/components/accueil/TerangaEtLivraison';
import { VenteFlash } from '@/components/accueil/VenteFlash';

/**
 * Page d'accueil (tâche 1.2, refonte du 18 déc. 2026).
 *
 * Ordre de lecture, pensé pour un téléphone : on dit qui l'on est (héros),
 * ce qu'on promet (bandeau), on fait choisir (univers, rayons), on donne
 * envie (vente flash, produits, « Je cuisine… », plats), on rassure
 * (étapes, engagements, livraison, FAQ) et on relance (appel final).
 *
 * La coquille (héros, bandeau, univers, étapes, engagements, FAQ) ne lit pas
 * la base : elle part immédiatement. Chaque bloc lu en base a sa propre
 * frontière de suspension, donc ils arrivent en parallèle, et chacun se
 * replie sur du vide si la base ne répond pas.
 */
export default async function PageAccueil() {
  const t = await getTranslations('accueil');

  return (
    <div
      data-accueil
      className="mx-auto w-full max-w-[1360px] overflow-x-clip px-4 py-4 sm:px-6 sm:py-8"
    >
      <HeroAccueil />
      <BandeauDefilant />

      <Suspense fallback={null}>
        <ChiffresCles />
      </Suspense>

      <SectionAccueil id="univers" titre={t('universTitre')} description={t('universDescription')}>
        <SelecteurUnivers />
      </SectionAccueil>

      {/* Repli vide : une vente flash est l'exception, pas la règle. */}
      <Suspense fallback={null}>
        <VenteFlash />
      </Suspense>

      <Suspense fallback={null}>
        <BlocRayons />
      </Suspense>

      <Suspense fallback={<SqueletteProduitsDuMoment />}>
        <BlocProduitsDuMoment />
      </Suspense>

      <Suspense fallback={null}>
        <BlocJeCuisine />
      </Suspense>

      <Suspense fallback={<SquelettePlatsPopulaires />}>
        <BlocPlatsPopulaires />
      </Suspense>

      <CommentCaMarche />
      <NosEngagements />

      <Suspense fallback={null}>
        <TerangaEtLivraison />
      </Suspense>

      <Suspense fallback={null}>
        <BlocPartenaires />
      </Suspense>

      <FaqAccueil />
    </div>
  );
}
