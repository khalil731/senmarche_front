import { getTranslations } from 'next-intl/server';

import { Carrousel, ElementCarrousel } from '@/components/accueil/Carrousel';
import { SectionAccueil } from '@/components/accueil/SectionAccueil';
import { SqueletteCarrousel } from '@/components/accueil/SqueletteCarrousel';
import { VignettePlat } from '@/components/shop/VignettePlat';
import { platsPopulaires } from '@/features/catalog/accueil';
import { navigationPrincipale } from '@/features/navigation/liens';

const ID = 'plats-populaires';
const LIEN_TOUT = navigationPrincipale.find((lien) => lien.icone === 'cuisine')!.href;

/** « Plats populaires » — l'entrée vers « Je cuisine… » (tâche 1.6). */
export async function BlocPlatsPopulaires() {
  const t = await getTranslations('accueil');
  const plats = await platsPopulaires();

  if (plats.length === 0) return null;

  return (
    <SectionAccueil
      id={ID}
      titre={t('platsPopulaires')}
      description={t('platsPopulairesDescription')}
      hrefTout={LIEN_TOUT}
    >
      <Carrousel id={ID}>
        {plats.map((plat, rang) => (
          <ElementCarrousel key={plat.id} rang={rang}>
            <VignettePlat plat={plat} cle={`${ID}-${rang}`} />
          </ElementCarrousel>
        ))}
      </Carrousel>
    </SectionAccueil>
  );
}

/** Repli affiché pendant la lecture : titre définitif, cartes en attente. */
export async function SquelettePlatsPopulaires() {
  const t = await getTranslations('accueil');

  return (
    <SectionAccueil
      id={ID}
      titre={t('platsPopulaires')}
      description={t('platsPopulairesDescription')}
      hrefTout={LIEN_TOUT}
    >
      <SqueletteCarrousel cle={ID} />
    </SectionAccueil>
  );
}
