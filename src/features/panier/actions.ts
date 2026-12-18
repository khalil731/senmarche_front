'use server';

import { offreActive, prixEffectif } from '@/features/catalog/flash';
import { headers } from 'next/headers';

import { publicProductWhere } from '@/features/catalog/visibility';
import { QUANTITE_MAX_PAR_LIGNE, type LignePanier } from '@/features/panier/lignes';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/** Synchronise le panier local avec le panier du compte et renvoie les prix fiables. */
export async function synchroniserPanier(
  lignesLocales: Array<{ produitId: string; quantite: number }>,
  fusionner = false,
): Promise<LignePanier[] | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  if (!Array.isArray(lignesLocales)) return null;

  const demandes = new Map<string, number>();
  for (const ligne of lignesLocales.slice(0, 100)) {
    if (
      !ligne ||
      typeof ligne.produitId !== 'string' ||
      ligne.produitId.length > 40 ||
      !Number.isInteger(ligne.quantite)
    )
      continue;
    demandes.set(ligne.produitId, Math.min(QUANTITE_MAX_PAR_LIGNE, Math.max(0, ligne.quantite)));
  }

  const cart = await prisma.cart.upsert({
    where: { userId: session.user.id },
    create: { userId: session.user.id },
    update: {},
    include: { items: { select: { productId: true, quantity: true } } },
  });
  const fusion = new Map(cart.items.map((item) => [item.productId, item.quantity]));
  for (const [id, quantite] of demandes) {
    fusion.set(
      id,
      Math.min(
        QUANTITE_MAX_PAR_LIGNE,
        fusionner === true ? (fusion.get(id) ?? 0) + quantite : quantite,
      ),
    );
  }

  const ids = [...fusion].filter(([, quantite]) => quantite > 0).map(([id]) => id);
  const produits = ids.length
    ? await prisma.product.findMany({
        where: { AND: [publicProductWhere(), { id: { in: ids }, stock: { gt: 0 } }] },
        select: {
          id: true,
          slug: true,
          name: true,
          saleUnit: true,
          price: true,
          stock: true,
          flashSales: offreActive(),
        },
      })
    : [];
  const lignes = produits.map((produit) => ({
    produitId: produit.id,
    slug: produit.slug,
    nom: produit.name,
    unite: produit.saleUnit,
    prixUnitaire: prixEffectif(produit),
    quantite: Math.min(fusion.get(produit.id) ?? 1, produit.stock, QUANTITE_MAX_PAR_LIGNE),
  }));

  await prisma.$transaction(async (tx) => {
    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    if (lignes.length) {
      await tx.cartItem.createMany({
        data: lignes.map((ligne) => ({
          cartId: cart.id,
          productId: ligne.produitId,
          quantity: ligne.quantite,
        })),
      });
    }
  });
  return lignes;
}
