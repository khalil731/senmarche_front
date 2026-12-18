'use server';

import { revalidatePath } from 'next/cache';
import { crediterBonus } from '@/features/fidelite/credit';
import { headers } from 'next/headers';

import {
  avisSchema,
  commentaireNettoye,
  depotAutorise,
  etatDepotAvis,
} from '@/features/catalog/avis';
import { publicProductWhere } from '@/features/catalog/visibility';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** La fiche produit vit sous `/[locale]`, donc son chemin de cache aussi. */
const CHEMIN_FICHE = '/[locale]/produit/[slug]';

export type ResultatAvis =
  | { success: true }
  | { success: false; reason: 'unauthorized' | 'invalid' | 'non-achete' | 'indisponible' };

/**
 * Dépose ou remplace l'avis d'un client sur un produit (tâche 1.5).
 *
 * Trois vérifications, toutes côté serveur et dans cet ordre : la session, la
 * forme de la saisie (Zod partagé avec le formulaire), puis le fait que **ce
 * compte a bien reçu ce produit**. Le client n'envoie que l'identifiant du
 * produit, jamais son droit d'écrire.
 *
 * Insertion unique sur la clé `(userId, productId)` : un client a un avis par produit,
 * qu'il peut corriger. La moyenne et le compteur de la fiche sont recalculés
 * dans la même transaction, à partir des avis publiés — sinon l'étoile affichée
 * et les avis listés racontent deux histoires différentes.
 */
export async function deposerAvis(input: unknown): Promise<ResultatAvis> {
  const saisie = avisSchema.safeParse(input);
  if (!saisie.success) return { success: false, reason: 'invalid' };
  const { productId, rating } = saisie.data;
  const comment = commentaireNettoye(saisie.data.comment);

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { success: false, reason: 'unauthorized' };

  const utilisateur = await prisma.user.findFirst({
    where: { id: session.user.id, isBlocked: false },
    select: { id: true },
  });
  if (!utilisateur) return { success: false, reason: 'unauthorized' };

  try {
    // Le produit doit encore être public : on ne laisse pas noter une fiche
    // dépubliée ou celle d'un partenaire suspendu (règle n° 13).
    const produit = await prisma.product.findFirst({
      where: { AND: [publicProductWhere(), { id: productId }] },
      select: { id: true },
    });
    if (!produit) return { success: false, reason: 'invalid' };

    const [ligneLivree, avisExistant] = await Promise.all([
      prisma.orderItem.findFirst({
        where: {
          productId,
          removedAt: null,
          order: { customerId: utilisateur.id, status: 'LIVREE' },
        },
        select: { id: true },
      }),
      prisma.review.findUnique({
        where: { userId_productId: { userId: utilisateur.id, productId } },
        select: { id: true },
      }),
    ]);

    const etat = etatDepotAvis({
      connecte: true,
      aRecuLeProduit: Boolean(ligneLivree),
      aDejaDepose: Boolean(avisExistant),
    });
    if (!depotAutorise(etat)) return { success: false, reason: 'non-achete' };

    await prisma.$transaction(async (tx) => {
      const cle = { userId: utilisateur.id, productId };
      const ajout = await tx.review.createMany({
        data: [{ ...cle, rating, comment }],
        skipDuplicates: true,
      });
      if (ajout.count) {
        await crediterBonus(
          tx,
          utilisateur.id,
          'AVIS',
          JSON.stringify([utilisateur.id, productId]),
        );
      } else {
        await tx.review.update({ where: { userId_productId: cle }, data: { rating, comment } });
      }

      const resume = await tx.review.aggregate({
        where: { productId, approved: true },
        _avg: { rating: true },
        _count: { _all: true },
      });
      const moyenne = resume._avg.rating ?? 0;
      await tx.product.update({
        where: { id: productId },
        data: {
          ratingAvg: Math.round(moyenne * 10) / 10,
          ratingCount: resume._count._all,
        },
      });
    });
  } catch (erreur) {
    console.error('[avis] dépôt impossible', erreur);
    return { success: false, reason: 'indisponible' };
  }

  revalidatePath('/[locale]/compte/fidelite', 'page');
  revalidatePath(CHEMIN_FICHE, 'page');
  return { success: true };
}
