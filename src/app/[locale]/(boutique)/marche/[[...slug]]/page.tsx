import { notFound } from 'next/navigation';

import { PageCatalogue } from '@/components/catalogue/PageCatalogue';
import { lireFiltres } from '@/features/catalog/filtres';

/**
 * Univers Marché et ses catégories (tâche 1.3).
 *
 * `/marche` = tout l'univers, `/marche/fruits` = une catégorie. Un seul
 * segment : les slugs de catégories sont uniques dans toute la base, donc
 * inutile d'écrire le chemin complet de l'arborescence dans l'URL (voir
 * `features/catalog/liste.ts`).
 *
 * `instant = false` : route volontairement bloquante.
 *
 * Une page de catalogue n'a pas de coquille à préparer d'avance — titre,
 * catégorie ouverte et filtres viennent tous de l'URL. Surtout, une catégorie
 * inconnue doit répondre un vrai 404 : `notFound()` appelé sous une frontière
 * de suspension arriverait après l'envoi des en-têtes et laisserait un 200,
 * donc une URL inventée indexable comme une vraie page. Le rendu reste
 * progressif : la grille garde sa propre suspension (`PageCatalogue`), donc
 * l'en-tête et les filtres s'affichent avant les produits.
 */
export const instant = false;

export default async function PageMarche({
  params,
  searchParams,
}: PageProps<'/[locale]/marche/[[...slug]]'>) {
  const [{ slug = [] }, requete] = await Promise.all([params, searchParams]);

  if (slug.length > 1) notFound();

  return <PageCatalogue univers="marche" slugCategorie={slug[0]} filtres={lireFiltres(requete)} />;
}
