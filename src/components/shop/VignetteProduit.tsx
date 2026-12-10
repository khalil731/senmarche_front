import { Link } from '@/i18n/navigation';

import { getTranslations } from 'next-intl/server';

import { SpeakButton } from '@/components/a11y/SpeakButton';
import { BoutonAjouterPanier } from '@/components/shop/BoutonAjouterPanier';
import { IllustrationCatalogue } from '@/components/shop/IllustrationCatalogue';
import { badgesProduit, prixVignette } from '@/features/catalog/badges';
import type { ProduitVignette } from '@/features/catalog/vignette';
import { formatFcfa } from '@/lib/money';

/**
 * Carte produit (tâche 1.4) — photo, nom FR + wolof, bouton 🔊, prix FCFA,
 * unité de vente, badges et ajout au panier avec le vol vers le panier.
 *
 * Elle sert partout : carrousels de l'accueil (tâche 1.2) et grilles de
 * catalogue (tâche 1.3).
 *
 * **Lien étiré, et non lien englobant.** Toute la carte mène à la fiche
 * produit, mais le lien reste un `<a>` autour du nom, étendu à la carte entière
 * par son `::before`. Un `<a>` qui envelopperait tout ne pourrait pas contenir
 * le bouton 🔊 ni le bouton « + » : un bouton dans un lien, c'est du HTML
 * invalide, et surtout c'est inutilisable au clavier et au lecteur d'écran.
 * Les deux boutons passent au-dessus de ce `::before` grâce à leur `z-10`.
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
   * Identifiant unique dans la page, pour l'`id` du motif SVG de l'illustration
   * et pour retrouver cette illustration au moment du vol vers le panier.
   * Ce n'est pas l'identifiant du produit : un même produit peut figurer dans
   * deux sections (vente flash **et** produits du moment), et deux `id`
   * identiques dans un document, c'est un document invalide.
   */
  cle: string;
  /** Prix de vente flash, qui remplace le prix public et le barre. */
  prixFlash?: number;
}) {
  const [t, tPartenaires] = await Promise.all([
    getTranslations('produit'),
    getTranslations('partenaires'),
  ]);

  const prix = prixVignette({ ...produit, prixFlash });
  const badges = badgesProduit(produit, prix);

  return (
    <article
      /* `isolate` : le `::before` du lien et le `z-10` des boutons se
         comparent dans le contexte d'empilement de la carte, pas dans celui de
         la page — sinon un bouton de carte passerait au-dessus de l'en-tête
         collant. `has-[a:focus-visible]` : au clavier, c'est la carte entière
         qui s'entoure, pas les deux mots du nom. */
      className="group relative isolate flex h-full flex-col rounded-card border border-border bg-background p-3 transition-transform duration-(--dur-micro) has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-primary motion-safe:hover:-translate-y-1"
    >
      <div className="relative">
        <IllustrationCatalogue nom={produit.name} cle={cle} origineDuVol />

        {prix.remise > 0 ? (
          <span className="absolute top-2 left-2 rounded-pill bg-piment px-2 py-1 text-xs font-extrabold text-white">
            {t('remise', { pourcent: prix.remise })}
          </span>
        ) : null}

        {/* Le « + » est posé dans le coin de la photo, et non à côté du prix.
            À 360 px la carte fait 158 px de large (2 par ligne, design system
            § 7) : un bouton de 48 px sur la même ligne ne laissait que 76 px au
            prix, alors que « 12 500 FCFA » en réclame 95 — le prix barré
            passait sous le bouton. Le prix a maintenant toute la largeur, ce
            qui est la condition du « prix en très gros » du § 4.
            Il reste hors de l'illustration : c'est elle que le vol clone, et
            on ne veut pas voir le bouton s'envoler avec. */}
        <BoutonAjouterPanier
          produitId={produit.id}
          slug={produit.slug}
          nom={produit.name}
          unite={produit.saleUnit}
          prixUnitaire={prix.prixAffiche}
          cleVol={cle}
          className="absolute right-2 bottom-2 size-12"
        />
      </div>

      <div className="mt-3 flex items-start gap-1">
        <h3 className="min-w-0 flex-1 font-display text-base leading-tight font-bold">
          <Link
            href={`/produit/${produit.slug}`}
            className="before:absolute before:inset-0 before:rounded-card before:content-[''] focus-visible:outline-none"
          >
            {produit.name}
          </Link>
        </h3>

        {/* Le 🔊 lit le nom : indispensable pour qui ne lit pas (règle n° 7).
            `-mt-2 -mr-2` récupère le remplissage de la cible de 48 px pour que
            le bouton n'écarte pas le titre du bord de la carte. */}
        {/* `texte` est le nom français : il n'alimente que la synthèse vocale,
            qui est française. Le wolof passe par `audioWo`, enregistré par une
            vraie voix — une voix française lisant « ñebbe » n'apprendrait rien
            à personne. */}
        <SpeakButton
          texte={produit.name}
          audioUrl={produit.audioWo}
          className="-mt-2 -mr-2 size-12"
        />
      </div>

      {produit.nameWo ? (
        <p lang="wo" className="text-sm text-muted-foreground">
          {produit.nameWo}
        </p>
      ) : null}

      {badges.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1">
          {badges.map((badge) => (
            <li
              key={badge}
              className="rounded-pill bg-soft px-2 py-0.5 text-xs font-semibold text-primary"
            >
              {t(badge)}
            </li>
          ))}
        </ul>
      ) : null}

      {produit.partner ? (
        <Link
          href={`/partenaire/${produit.partner.slug}`}
          className="relative z-10 mt-2 inline-flex w-fit max-w-full rounded-pill border border-border bg-background px-2 py-1 text-left text-xs font-semibold text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {tPartenaires('badge', {
            type: tPartenaires(`types.${produit.partner.type}`),
            nom: produit.partner.market ?? produit.partner.name,
          })}
        </Link>
      ) : null}

      {/* `mt-auto` : les prix s'alignent d'une carte à l'autre, quel que soit
          le nombre de lignes du nom ou de badges. */}
      {/* `mt-auto` : les prix s'alignent d'une carte à l'autre, quel que soit
          le nombre de lignes du nom ou de badges. */}
      <p className="mt-auto pt-3">
        {/* `flex-wrap` et `gap-x-2` plutôt qu'une marge : deux `<span>` collés
            dans le JSX ne sont séparés par aucun nœud de texte, donc par aucune
            occasion de retour à la ligne. Le prix barré restait sur la ligne du
            prix courant et débordait de la carte. */}
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-xl font-extrabold text-foreground">
            {formatFcfa(prix.prixAffiche)}
          </span>
          {prix.prixBarre ? (
            <span className="text-sm text-muted-foreground line-through">
              {formatFcfa(prix.prixBarre)}
            </span>
          ) : null}
        </span>
        {/* « par tas », « par kg », « par boîte 70 g » : l'unité de vente du
            marché telle quelle. Un article défini ne marcherait pas, les
            unités n'ont ni le même genre ni le même nombre. */}
        <span className="block text-xs text-muted-foreground">
          {t('unite', { unite: produit.saleUnit })}
        </span>
      </p>
    </article>
  );
}
