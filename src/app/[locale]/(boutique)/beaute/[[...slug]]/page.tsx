import { notFound } from 'next/navigation';

import { PageCatalogue } from '@/components/catalogue/PageCatalogue';
import { lireFiltres } from '@/features/catalog/filtres';

/**
 * Univers Beauté et ses catégories (tâche 1.3).
 *
 * Même page que le Marché, autre univers : l'habillage rose n'apparaît que si
 * le profil est en `gender = F` (règle n° 6), et il est posé par
 * `UniversSelonRoute`, pas ici.
 *
 * Le catalogue Beauté n'est pas encore saisi (tâche 4.8) : la grille s'affiche
 * donc vide, avec le message prévu pour ça plutôt qu'une page cassée.
 *
 * `instant = false` : même raison qu'au Marché — un vrai 404 pour une
 * catégorie inconnue vaut mieux qu'une coquille préparée d'avance.
 */
export const instant = false;

export default async function PageBeaute({
  params,
  searchParams,
}: PageProps<'/[locale]/beaute/[[...slug]]'>) {
  const [{ slug = [] }, requete] = await Promise.all([params, searchParams]);

  if (slug.length > 1) notFound();

  return <PageCatalogue univers="beaute" slugCategorie={slug[0]} filtres={lireFiltres(requete)} />;
}
