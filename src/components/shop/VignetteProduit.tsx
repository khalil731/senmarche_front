import Link from 'next/link';

import { getTranslations } from 'next-intl/server';

import { IllustrationCatalogue } from '@/components/shop/IllustrationCatalogue';
import { estDeSaison } from '@/features/catalog/saison';
import type { ProduitVignette } from '@/features/catalog/vignette';
import { formatFcfa, remisePourcent } from '@/lib/money';

/**
 * Carte produit réduite, pour les carrousels de l'accueil.
 *
 * La carte complète — bouton 🔊, sélecteur de quantité, ajout au panier avec
 * l'animation « vol vers le panier » — est la tâche 1.4 : ici on s'arrête à ce
 * que l'accueil doit montrer (photo, nom FR + wolof, prix, unité, badges).
 *
 * Prix en très gros et unité de vente juste à côté (design system § 4) : au
 * marché on achète « un tas » ou « un kilo », pas une quantité abstraite.
 */
export async function VignetteProduit({
  produit,
  cle,
  prixFlash,
}: {
  produit: ProduitVignette;
  /**
   * Identifiant unique dans la page, pour l'`id` du motif SVG de l'illustration.
   * Ce n'est pas l'identifiant du produit : un même produit peut figurer dans
   * deux sections (vente flash **et** produits du moment), et deux `id`
   * identiques dans un document, c'est un document invalide.
   */
  cle: string;
  /** Prix de vente flash, qui remplace le prix public et le barre. */
  prixFlash?: number;
}) {
  const t = await getTranslations('produit');

  const prixAffiche = prixFlash ?? produit.price;
  // Un prix barré vient soit de la vente flash, soit du `compareAt` de la fiche.
  const prixBarre = prixFlash ? produit.price : (produit.compareAt ?? null);
  const remise = prixBarre ? remisePourcent(prixBarre, prixAffiche) : 0;

  return (
    <Link
      href={`/produit/${produit.slug}`}
      className="group flex h-full flex-col rounded-card border border-border bg-background p-3 transition-transform duration-(--dur-micro) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-safe:hover:-translate-y-1"
    >
      <div className="relative">
        <IllustrationCatalogue nom={produit.name} cle={cle} />

        {remise > 0 ? (
          <span className="absolute top-2 left-2 rounded-pill bg-piment px-2 py-1 text-xs font-extrabold text-white">
            {t('remise', { pourcent: remise })}
          </span>
        ) : null}
      </div>

      <h3 className="mt-3 font-display text-base leading-tight font-bold">{produit.name}</h3>
      {produit.nameWo ? (
        <p lang="wo" className="text-sm text-muted-foreground">
          {produit.nameWo}
        </p>
      ) : null}

      <div className="mt-2 flex flex-wrap gap-1">
        {produit.isLocal ? <Badge libelle={t('local')} /> : null}
        {estDeSaison(produit.seasonMonths) ? <Badge libelle={t('deSaison')} /> : null}
      </div>

      {/* `mt-auto` : les prix s'alignent d'une carte à l'autre, quel que soit
          le nombre de lignes du nom ou de badges. */}
      <p className="mt-auto pt-3">
        <span className="font-display text-xl font-extrabold text-foreground">
          {formatFcfa(prixAffiche)}
        </span>
        {prixBarre ? (
          <span className="ml-2 text-sm text-muted-foreground line-through">
            {formatFcfa(prixBarre)}
          </span>
        ) : null}
        {/* « par tas », « par kg », « par boîte 70 g » : l'unité de vente du
            marché telle quelle. Un article défini ne marcherait pas, les unités
            n'ont ni le même genre ni le même nombre. */}
        <span className="block text-xs text-muted-foreground">
          {t('unite', { unite: produit.saleUnit })}
        </span>
      </p>
    </Link>
  );
}

function Badge({ libelle }: { libelle: string }) {
  return (
    <span className="rounded-pill bg-soft px-2 py-0.5 text-xs font-semibold text-primary">
      {libelle}
    </span>
  );
}
