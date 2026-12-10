import { rechercher } from '@/features/search/recherche';

const ENTETES = { 'Cache-Control': 'no-store, max-age=0' };

export async function GET(request: Request) {
  const url = new URL(request.url);
  const requete = url.searchParams.get('q')?.trim() ?? '';
  if (requete.length < 2) {
    return Response.json({ etat: 'disponible', produits: [], plats: [] }, { headers: ENTETES });
  }

  const resultats = await rechercher(requete, 4);
  return Response.json(resultats, {
    status: resultats.etat === 'disponible' ? 200 : 503,
    headers: ENTETES,
  });
}
