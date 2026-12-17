import { urlMedia } from '@/features/media/image';
import { prisma } from '@/lib/prisma';

/**
 * Efface les images que plus rien n'utilise (décision du 17 déc., § 8 du
 * document 10 : les photos restent en base).
 *
 * Une image devient orpheline quand elle a été envoyée depuis un formulaire
 * puis retirée, ou quand la page a été abandonnée avant l'enregistrement.
 * Sans ce ménage, la table grossirait sans fin — c'est la contrepartie du
 * stockage en base, et elle se règle ici.
 *
 * Deux précautions, parce qu'un ménage trop zélé est pire que pas de ménage :
 *
 *  1. **délai de grâce** : une image de moins de 24 h n'est jamais touchée.
 *     Elle est peut-être dans un formulaire ouvert en ce moment même ;
 *  2. **tous les champs qui portent une image sont interrogés**, y compris
 *     ceux qu'aucun formulaire du dashboard ne remplit encore (bannières,
 *     avis, photos de réclamation). Si un champ s'ajoute au schéma, il
 *     s'ajoute dans `referencesUtilisees()` — sinon ce ménage supprimera des
 *     images en service.
 */

export const DELAI_GRACE_HEURES = 24;
export const LOT_NETTOYAGE = 200;

export async function nettoyerImagesOrphelines(lot = LOT_NETTOYAGE) {
  const limite = new Date(Date.now() - DELAI_GRACE_HEURES * 3_600_000);

  const candidates = await prisma.mediaAsset.findMany({
    where: { createdAt: { lt: limite } },
    select: { id: true },
    orderBy: { createdAt: 'asc' },
    take: Math.min(Math.max(1, Math.trunc(lot) || 1), 1_000),
  });
  if (candidates.length === 0) return { examinees: 0, supprimees: 0 };

  const urls = candidates.map((media) => urlMedia(media.id));
  const utilisees = await referencesUtilisees(urls);

  const aSupprimer = candidates.filter((media) => !utilisees.has(urlMedia(media.id)));
  if (aSupprimer.length === 0) return { examinees: candidates.length, supprimees: 0 };

  const suppression = await prisma.mediaAsset.deleteMany({
    where: { id: { in: aSupprimer.map((media) => media.id) } },
  });

  return { examinees: candidates.length, supprimees: suppression.count };
}

/** Parmi ces adresses, celles qu'au moins une ligne du schéma référence. */
async function referencesUtilisees(urls: string[]): Promise<Set<string>> {
  const [produits, plats, categories, partenaires, utilisateurs, avis, bannieres, reclamations] =
    await Promise.all([
      prisma.product.findMany({ where: { images: { hasSome: urls } }, select: { images: true } }),
      prisma.dish.findMany({ where: { image: { in: urls } }, select: { image: true } }),
      prisma.category.findMany({ where: { image: { in: urls } }, select: { image: true } }),
      prisma.partner.findMany({ where: { photo: { in: urls } }, select: { photo: true } }),
      prisma.user.findMany({ where: { image: { in: urls } }, select: { image: true } }),
      prisma.review.findMany({ where: { photos: { hasSome: urls } }, select: { photos: true } }),
      prisma.banner.findMany({ where: { image: { in: urls } }, select: { image: true } }),
      prisma.claim.findMany({ where: { photos: { hasSome: urls } }, select: { photos: true } }),
    ]);

  const utilisees = new Set<string>();
  for (const produit of produits) for (const url of produit.images) utilisees.add(url);
  for (const avisUn of avis) for (const url of avisUn.photos) utilisees.add(url);
  for (const reclamation of reclamations) for (const url of reclamation.photos) {
    utilisees.add(url);
  }
  for (const ligne of [...plats, ...categories, ...utilisateurs, ...bannieres]) {
    if (ligne.image) utilisees.add(ligne.image);
  }
  for (const partenaire of partenaires) if (partenaire.photo) utilisees.add(partenaire.photo);

  return utilisees;
}
