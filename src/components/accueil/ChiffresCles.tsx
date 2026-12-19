import { CookingPot, Map, ShoppingBasket, Wallet } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { chiffresAccueil } from '@/features/catalog/accueil';

/**
 * Quatre chiffres, comptés en base, qui montent quand ils entrent à l'écran.
 *
 * Le nombre réel est écrit en texte (lu par les lecteurs d'écran, affiché tel
 * quel sans animation) ; la copie animée est un compteur CSS posé à côté,
 * `aria-hidden`. Voir `.compteur-anime` dans `styles/accueil.css`.
 */
export async function ChiffresCles() {
  const [t, chiffres] = await Promise.all([getTranslations('accueil.chiffres'), chiffresAccueil()]);
  if (!chiffres) return null;

  const cartes = [
    { valeur: chiffres.produits, libelle: t('produits'), Icone: ShoppingBasket },
    { valeur: chiffres.plats, libelle: t('plats'), Icone: CookingPot },
    { valeur: chiffres.regions, libelle: t('regions'), Icone: Map },
    { valeur: 0, libelle: t('minimum'), Icone: Wallet },
  ];

  return (
    <section aria-label={t('titre')} className="mt-8">
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cartes.map(({ valeur, libelle, Icone }, rang) => (
          <li
            key={libelle}
            data-reveal
            className="flex items-center gap-3 rounded-card border border-border bg-background p-4 sm:p-5"
            style={{ '--rang': rang } as React.CSSProperties}
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-soft text-primary sm:size-12">
              <Icone aria-hidden className="size-5 sm:size-6" strokeWidth={2.2} />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-2xl leading-none font-extrabold text-primary sm:text-3xl">
                <span className="compteur-texte">{valeur}</span>
                <span
                  aria-hidden="true"
                  className="compteur-anime"
                  style={{ '--cible': valeur } as React.CSSProperties}
                />
              </span>
              <span className="mt-1 block text-xs leading-snug font-semibold text-muted-foreground sm:text-sm">
                {libelle}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
