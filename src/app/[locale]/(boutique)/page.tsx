import { Suspense } from 'react';

import { getTranslations } from 'next-intl/server';

import {
  BlocPlatsPopulaires,
  SquelettePlatsPopulaires,
} from '@/components/accueil/BlocPlatsPopulaires';
import {
  BlocProduitsDuMoment,
  SqueletteProduitsDuMoment,
} from '@/components/accueil/BlocProduitsDuMoment';
import { HeroAccueil } from '@/components/accueil/HeroAccueil';
import { BlocPartenaires } from '@/components/accueil/BlocPartenaires';
import { SectionAccueil } from '@/components/accueil/SectionAccueil';
import { SelecteurUnivers } from '@/components/accueil/SelecteurUnivers';
import { VenteFlash } from '@/components/accueil/VenteFlash';

/**
 * Page d'accueil (tâche 1.2).
 *
 * Server Component de bout en bout : seuls le sélecteur d'univers, les flèches
 * des carrousels et le compte à rebours embarquent du JS (règle n° 10).
 *
 * Le héros et le sélecteur d'univers ne dépendent d'aucune donnée : ils
 * composent la coquille, préparée d'avance et servie immédiatement. Les trois
 * blocs lus en base arrivent ensuite, chacun derrière sa propre frontière de
 * suspension — donc en parallèle, et sans qu'une requête lente retienne les
 * autres. C'est ce qui compte sur une connexion mobile à Dakar.
 *
 * Chaque bloc se replie sur du vide si la base ne répond pas (voir
 * `features/catalog/accueil.ts`) : une section sans contenu disparaît plutôt
 * que d'afficher une rangée vide.
 */
export default async function PageAccueil() {
  const t = await getTranslations('accueil');

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 sm:py-10">
      <HeroAccueil />

      <SectionAccueil id="univers" titre={t('universTitre')} description={t('universDescription')}>
        <SelecteurUnivers />
      </SectionAccueil>

      {/* Repli vide : une vente flash est l'exception, pas la règle, et un
          bandeau rouge en attente sur chaque visite serait un faux espoir. */}
      <Suspense fallback={null}>
        <VenteFlash />
      </Suspense>

      <Suspense fallback={<SqueletteProduitsDuMoment />}>
        <BlocProduitsDuMoment />
      </Suspense>

      <Suspense fallback={<SquelettePlatsPopulaires />}>
        <BlocPlatsPopulaires />
      </Suspense>

      <Suspense fallback={null}><BlocPartenaires /></Suspense>
    </div>
  );
}
