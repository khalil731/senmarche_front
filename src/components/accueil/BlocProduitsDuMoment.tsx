import { getTranslations } from 'next-intl/server';

import { Carrousel, ElementCarrousel } from '@/components/accueil/Carrousel';
import { SectionAccueil } from '@/components/accueil/SectionAccueil';
import { SqueletteCarrousel } from '@/components/accueil/SqueletteCarrousel';
import { VignetteProduit } from '@/components/shop/VignetteProduit';
import { produitsDuMoment } from '@/features/catalog/accueil';
import { navigationPrincipale } from '@/features/navigation/liens';

/* Le bloc et son squelette partagent ces valeurs : le titre doit être le même
   dans la coquille rendue d'avance et dans le contenu qui arrive après. */
const ID = 'produits-du-moment';
const LIEN_TOUT = navigationPrincipale.find((lien) => lien.icone === 'marche')!.href;

/** « Produits du moment » — carrousel lu en base. */
export async function BlocProduitsDuMoment() {
  const t = await getTranslations('accueil');
  const produits = await produitsDuMoment();

  // Base injoignable ou catalogue vide : mieux vaut pas de section qu'une
  // rangée vide.
  if (produits.length === 0) return null;

  return (
    <SectionAccueil
      id={ID}
      titre={t('produitsDuMoment')}
      description={t('produitsDuMomentDescription')}
      hrefTout={LIEN_TOUT}
    >
      <Carrousel id={ID}>
        {produits.map((produit, rang) => (
          <ElementCarrousel key={produit.id} rang={rang}>
            <VignetteProduit produit={produit} cle={`${ID}-${rang}`} />
          </ElementCarrousel>
        ))}
      </Carrousel>
    </SectionAccueil>
  );
}

/** Repli affiché pendant la lecture : titre définitif, cartes en attente. */
export async function SqueletteProduitsDuMoment() {
  const t = await getTranslations('accueil');

  return (
    <SectionAccueil
      id={ID}
      titre={t('produitsDuMoment')}
      description={t('produitsDuMomentDescription')}
      hrefTout={LIEN_TOUT}
    >
      <SqueletteCarrousel cle={ID} />
    </SectionAccueil>
  );
}
