import { Zap } from 'lucide-react';
import { getFormatter, getTranslations } from 'next-intl/server';

import { Carrousel, ElementCarrousel } from '@/components/accueil/Carrousel';
import { CompteARebours } from '@/components/accueil/CompteARebours';
import { MotifWax } from '@/components/motion/MotifWax';
import { VignetteProduit } from '@/components/shop/VignetteProduit';
import { venteFlashEnCours } from '@/features/catalog/accueil';

/**
 * Bandeau « vente flash » : fond rouge piment (design system § 2 : le piment
 * est la couleur des ventes flash), compte à rebours, produits en promotion.
 *
 * Le bandeau ne s'affiche que si le serveur a trouvé une vente en cours : rien
 * ici ne dépend de l'horloge du téléphone pour décider si la promotion existe.
 */
export async function VenteFlash() {
  const vente = await venteFlashEnCours();

  // Pas de vente en cours : pas de bandeau. C'est le cas le plus fréquent.
  if (!vente) return null;

  const t = await getTranslations('accueil');
  const format = await getFormatter();

  // Échéance en clair, pour la version lue par les lecteurs d'écran.
  const echeanceLue = format.dateTime(new Date(vente.finIso), {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Africa/Dakar',
  });

  return (
    <section
      className="shadow-theme relative isolate mt-12 overflow-hidden rounded-card bg-piment px-5 py-6 text-white sm:px-8"
      aria-labelledby="titre-vente-flash"
    >
      <MotifWax cle="flash" echelle={0.8} dureeSecondes={40} className="text-white/10" />

      <div className="relative flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-extrabold tracking-wide uppercase">
            <Zap aria-hidden className="anim-pulsation size-5" strokeWidth={2.6} />
            {t('venteFlash')}
          </p>
          <h2 id="titre-vente-flash" className="mt-1 font-display text-2xl font-extrabold">
            {vente.titre}
          </h2>
        </div>

        <CompteARebours finIso={vente.finIso} echeanceLue={echeanceLue} />
      </div>

      <div className="relative mt-5">
        <Carrousel id="vente-flash" debordement="bandeau">
          {vente.articles.map((article, rang) => (
            <ElementCarrousel key={article.id} rang={rang}>
              <VignetteProduit
                produit={article.produit}
                cle={`vente-flash-${rang}`}
                prixFlash={article.prixFlash}
              />
            </ElementCarrousel>
          ))}
        </Carrousel>
      </div>
    </section>
  );
}
