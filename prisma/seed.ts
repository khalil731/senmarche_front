/**
 * Seed Sen Marché — lit data/*.json et remplit la base.
 *
 * Idempotent : tout passe par des `upsert` avec des identifiants déterministes
 * (l'`id` vaut le slug), donc le script peut être relancé sans dupliquer.
 *
 * ⚠️ Les prix sont les fourchettes INDICATIVES du kit, pas des prix réels.
 * Ils doivent être remplacés par les relevés des vendeurs partenaires
 * (voir docs/07_SOURCES_DE_DONNEES_ET_IMAGES.md).
 */
import 'dotenv/config';

import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { PrismaPg } from '@prisma/adapter-pg';

import {
  PrismaClient,
  type DeliveryAvailability,
  type PaymentProvider,
  type PartnerSource,
  type PartnerStatus,
  type PartnerType,
} from '../src/generated/prisma/client';
import { appliquerRemise, arrondiPiece, assertFcfa } from '../src/lib/money';

const DATA_DIR = path.join(process.cwd(), 'data');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

// ---------------------------------------------------------------- types data

type ProduitsFile = {
  categories: { id: string; nom: string; univers: string; parent?: string }[];
  produits: {
    id: string;
    slug: string;
    nom: string;
    nomWolof: string | null;
    categorie: string;
    uniteVente: string;
    poidsUniteG: number;
    prixIndicatifFCFA: [number, number];
    local: boolean;
    saison: string[] | null;
    image: string;
    audio: string;
  }[];
};

type PlatsFile = {
  plats: {
    id: string;
    slug: string;
    nom: string;
    nomWolof: string | null;
    description: string;
    tempsPreparationMin: number;
    niveauBudget: string;
    image: string;
    audio: string;
    tags: string[];
    substituts?: Record<string, string[]>;
    ingredients: {
      produit: string;
      quantiteParPersonne: number;
      unite: string;
      optionnel: boolean;
    }[];
  }[];
};

type RegionsFile = {
  regions: {
    code: string;
    slug: string;
    name: string;
    capital: string;
    delivery: 'available' | 'soon' | 'later';
    deliveryFee: number | null;
    etaHours: number | null;
  }[];
  dakarZones: { slug: string; name: string; fee: number }[];
};

type PartenairesFile = {
  partenaires: {
    slug: string;
    type: string;
    name: string;
    contactName?: string;
    phone: string;
    payoutProvider: string;
    payoutPhone: string;
    market: string | null;
    regionId: string;
    gieNumber?: string;
    gieMembers?: number;
    story?: string;
    tauxMarge: number;
    source: string;
    statut: string;
    produits: string[];
  }[];
};

async function lire<T>(fichier: string): Promise<T> {
  return JSON.parse(await readFile(path.join(DATA_DIR, fichier), 'utf8')) as T;
}

// ------------------------------------------------------------------ helpers

const MOIS: Record<string, number> = {
  janvier: 1,
  fevrier: 2,
  mars: 3,
  avril: 4,
  mai: 5,
  juin: 6,
  juillet: 7,
  aout: 8,
  septembre: 9,
  octobre: 10,
  novembre: 11,
  decembre: 12,
};

function moisEnNumeros(saison: string[] | null): number[] {
  if (!saison) return [];
  return saison.map((m) => {
    const numero = MOIS[m.toLowerCase()];
    if (!numero) throw new Error(`Mois inconnu dans data/produits-marche.json : « ${m} »`);
    return numero;
  });
}

/**
 * Prix de départ = milieu de la fourchette indicative, arrondi à 5 FCFA.
 * Entier obligatoire (règle n° 1 de CLAUDE.md) — à remplacer par les vrais prix.
 */
function prixDeDepart([min, max]: [number, number]): number {
  return Math.ceil((min + max) / 2 / 5) * 5;
}

const DISPONIBILITE: Record<RegionsFile['regions'][number]['delivery'], DeliveryAvailability> = {
  available: 'AVAILABLE',
  soon: 'SOON',
  later: 'LATER',
};

// --------------------------------------------------------------------- seed

async function seedRegions(data: RegionsFile) {
  for (const region of data.regions) {
    await prisma.region.upsert({
      where: { id: region.code },
      update: {
        slug: region.slug,
        name: region.name,
        capital: region.capital,
        availability: DISPONIBILITE[region.delivery],
      },
      create: {
        id: region.code,
        slug: region.slug,
        name: region.name,
        capital: region.capital,
        availability: DISPONIBILITE[region.delivery],
      },
    });
  }

  // Au lancement, seul Dakar est livré : ses zones portent les frais réels.
  for (const zone of data.dakarZones) {
    await prisma.deliveryZone.upsert({
      where: { id: zone.slug },
      update: { name: zone.name, fee: zone.fee, regionId: 'SN-DK' },
      create: {
        id: zone.slug,
        slug: zone.slug,
        name: zone.name,
        fee: zone.fee,
        regionId: 'SN-DK',
      },
    });
  }

  console.log(`  régions : ${data.regions.length} · zones Dakar : ${data.dakarZones.length}`);
}

async function seedCategories(data: ProduitsFile) {
  // Les parents d'abord, pour que la relation « Sub » puisse pointer dessus.
  const ordonnees = [...data.categories].sort((a, b) => (a.parent ? 1 : 0) - (b.parent ? 1 : 0));

  for (const [index, categorie] of ordonnees.entries()) {
    await prisma.category.upsert({
      where: { id: categorie.id },
      update: {
        name: categorie.nom,
        parentId: categorie.parent ?? null,
        sortOrder: index,
      },
      create: {
        id: categorie.id,
        slug: categorie.id,
        name: categorie.nom,
        universe: categorie.univers === 'beaute' ? 'BEAUTE' : 'MARCHE',
        parentId: categorie.parent ?? null,
        sortOrder: index,
      },
    });
  }

  console.log(`  catégories : ${data.categories.length}`);
}

async function seedProduits(data: ProduitsFile) {
  for (const produit of data.produits) {
    const champs = {
      slug: produit.slug,
      name: produit.nom,
      nameWo: produit.nomWolof,
      universe: 'MARCHE' as const,
      categoryId: produit.categorie,
      price: prixDeDepart(produit.prixIndicatifFCFA),
      saleUnit: produit.uniteVente,
      unitWeightG: produit.poidsUniteG,
      isLocal: produit.local,
      seasonMonths: moisEnNumeros(produit.saison),
      images: [produit.image],
      audioWo: produit.audio,
      // Pas de stock réel avant la saisie du catalogue (tâche 4.8) : on met de
      // quoi tester le parcours de commande de bout en bout.
      stock: 50,
    };

    await prisma.product.upsert({
      where: { id: produit.id },
      update: champs,
      create: { id: produit.id, ...champs },
    });
  }

  console.log(`  produits : ${data.produits.length} (prix indicatifs à remplacer)`);
}

async function seedPlats(data: PlatsFile) {
  let nbIngredients = 0;

  for (const plat of data.plats) {
    const champs = {
      slug: plat.slug,
      name: plat.nom,
      nameWo: plat.nomWolof,
      description: plat.description,
      prepMinutes: plat.tempsPreparationMin,
      budgetLevel: plat.niveauBudget,
      image: plat.image,
      audioWo: plat.audio,
      tags: plat.tags,
    };

    await prisma.dish.upsert({
      where: { id: plat.id },
      update: champs,
      create: { id: plat.id, ...champs },
    });

    // Les ingrédients sont réécrits à chaque seed : c'est la source de vérité
    // du moteur « Je cuisine… » et les quantités vont bouger après validation
    // par une cuisinière.
    await prisma.dishIngredient.deleteMany({ where: { dishId: plat.id } });
    await prisma.dishIngredient.createMany({
      data: plat.ingredients.map((ingredient) => ({
        dishId: plat.id,
        productId: ingredient.produit,
        qtyPerPerson: ingredient.quantiteParPersonne,
        unit: ingredient.unite,
        optional: ingredient.optionnel,
        substituteSlugs: plat.substituts?.[ingredient.produit] ?? [],
      })),
    });

    nbIngredients += plat.ingredients.length;
  }

  console.log(`  plats : ${data.plats.length} · ingrédients : ${nbIngredients}`);
}

async function seedPartenaires(data: PartenairesFile) {
  for (const partenaire of data.partenaires) {
    const champs = {
      slug: partenaire.slug,
      type: partenaire.type as PartnerType,
      name: partenaire.name,
      contactName: partenaire.contactName ?? null,
      phone: partenaire.phone,
      payoutPhone: partenaire.payoutPhone,
      payoutProvider: partenaire.payoutProvider as PaymentProvider,
      market: partenaire.market,
      regionId: partenaire.regionId,
      gieNumber: partenaire.gieNumber ?? null,
      gieMembers: partenaire.gieMembers ?? null,
      story: partenaire.story ?? null,
      marginRate: partenaire.tauxMarge,
      source: partenaire.source as PartnerSource,
      // Exemples fictifs : aucun n'est VALIDE, donc aucun produit de partenaire
      // n'est publiable tant qu'un admin n'a pas instruit le dossier
      // (cahier des charges § 4 bis, voies A et B).
      status: partenaire.statut as PartnerStatus,
    };

    const cree = await prisma.partner.upsert({
      where: { id: partenaire.slug },
      update: champs,
      create: { id: partenaire.slug, ...champs },
    });

    // Prix de cession de départ : on remonte depuis le prix public indicatif et
    // la marge du partenaire. À remplacer par les prix déclarés par le partenaire.
    for (const produitId of partenaire.produits) {
      const produit = await prisma.product.findUnique({
        where: { id: produitId },
        select: { price: true },
      });
      if (!produit) continue;

      await prisma.product.update({
        where: { id: produitId },
        data: {
          partnerId: cree.id,
          costPrice: assertFcfa(Math.round(produit.price / (1 + partenaire.tauxMarge / 100))),
        },
      });
    }
  }

  const parStatut = data.partenaires.reduce<Record<string, number>>((acc, p) => {
    acc[p.statut] = (acc[p.statut] ?? 0) + 1;
    return acc;
  }, {});
  const detail = Object.entries(parStatut)
    .map(([statut, n]) => `${n} ${statut}`)
    .join(', ');
  console.log(`  partenaires : ${data.partenaires.length} exemples (${detail})`);
}

/**
 * Mise en avant et vente flash de démonstration, pour que l'accueil
 * (tâche 1.2) ait quelque chose à montrer avant la saisie du vrai catalogue.
 *
 * ⚠️ Données de démonstration, comme les prix : la mise en avant et les ventes
 * flash seront pilotées depuis l'administration (tâches 3.4 et 3.9).
 */
const PRODUITS_EN_AVANT = [
  'riz-brise',
  'thiof',
  'tomate',
  'oignon',
  'huile',
  'carotte',
  'concentre-tomate',
  'netetou',
  'yaboy',
  'bissap',
  'pate-arachide',
  'lait-caille',
] as const;

/** Remise de la vente flash de démonstration, en pourcentage. */
const REMISE_FLASH = 20;
const PRODUITS_FLASH = ['oignon', 'huile', 'riz-brise', 'concentre-tomate', 'sucre'] as const;
const ID_VENTE_FLASH = 'demo-vente-flash';

async function seedPromotions() {
  await prisma.product.updateMany({
    where: { id: { in: [...PRODUITS_EN_AVANT] } },
    data: { isFeatured: true },
  });

  // Fenêtre recalculée à chaque seed : relancer le script remet la vente de
  // démonstration en cours, sans jamais en créer une deuxième.
  const debut = new Date();
  const fin = new Date(debut.getTime() + 7 * 24 * 60 * 60 * 1000);

  await prisma.flashSale.upsert({
    where: { id: ID_VENTE_FLASH },
    update: { startsAt: debut, endsAt: fin },
    create: {
      id: ID_VENTE_FLASH,
      title: 'Les prix du ceebu jën',
      startsAt: debut,
      endsAt: fin,
    },
  });

  const produits = await prisma.product.findMany({
    where: { id: { in: [...PRODUITS_FLASH] } },
    select: { id: true, price: true },
  });

  await prisma.flashSaleItem.deleteMany({ where: { flashSaleId: ID_VENTE_FLASH } });
  await prisma.flashSaleItem.createMany({
    data: produits.map((produit) => ({
      flashSaleId: ID_VENTE_FLASH,
      productId: produit.id,
      // Arrondi à 5 FCFA : au marché, on ne rend pas la monnaie sur 1 F.
      salePrice: assertFcfa(arrondiPiece(appliquerRemise(produit.price, REMISE_FLASH))),
    })),
  });

  console.log(
    `  promotions : ${PRODUITS_EN_AVANT.length} produits mis en avant · vente flash de démonstration (${produits.length} articles, −${REMISE_FLASH} %)`,
  );
}

async function main() {
  console.log('Seed Sen Marché');

  const [regions, produits, plats, partenaires] = await Promise.all([
    lire<RegionsFile>('regions-senegal.json'),
    lire<ProduitsFile>('produits-marche.json'),
    lire<PlatsFile>('plats.json'),
    lire<PartenairesFile>('partenaires-exemple.json'),
  ]);

  await seedRegions(regions);
  await seedCategories(produits);
  await seedProduits(produits);
  await seedPlats(plats);
  await seedPartenaires(partenaires);
  await seedPromotions();

  console.log('Terminé.');
}

main()
  .catch((erreur) => {
    console.error(erreur);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
