import { getTranslations } from 'next-intl/server';

import { formatFcfa } from '@/lib/money';
import { prisma } from '@/lib/prisma';

/**
 * Panneau de vérification du sprint 0 : prouve que la chaîne
 * PostgreSQL → Prisma → Server Component fonctionne de bout en bout.
 *
 * À supprimer quand la vraie page d'accueil arrive (tâche 1.2).
 */
export async function EtatBase() {
  const t = await getTranslations('verification');

  let mesures: Awaited<ReturnType<typeof compter>>;
  try {
    mesures = await compter();
  } catch {
    // La base peut simplement ne pas être démarrée : on l'annonce au
    // développeur au lieu de faire tomber toute la page.
    return (
      <p
        role="status"
        className="rounded-card border border-piment/40 bg-piment/10 p-4 text-sm text-foreground"
      >
        {t('indisponible')}
      </p>
    );
  }

  const {
    regions,
    zones,
    categories,
    produits,
    plats,
    ingredients,
    partenaires,
    regionsOuvertes,
    zoneMoinsChere,
  } = mesures;

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <Mesure libelle={t('regions')} valeur={String(regions)} />
      <Mesure libelle={t('livraisonOuverte')} valeur={String(regionsOuvertes)} />
      <Mesure libelle={t('zonesDakar')} valeur={String(zones)} />
      <Mesure libelle={t('categories')} valeur={String(categories)} />
      <Mesure libelle={t('produits')} valeur={String(produits)} />
      <Mesure libelle={t('plats')} valeur={String(plats)} />
      <Mesure libelle={t('ingredients')} valeur={String(ingredients)} />
      <Mesure libelle={t('partenaires')} valeur={String(partenaires)} />
      {zoneMoinsChere ? (
        <Mesure
          libelle={t('fraisMinimum')}
          valeur={formatFcfa(zoneMoinsChere.fee)}
          detail={zoneMoinsChere.name}
        />
      ) : null}
    </dl>
  );
}

function compter() {
  return Promise.all([
    prisma.region.count(),
    prisma.deliveryZone.count(),
    prisma.category.count(),
    prisma.product.count(),
    prisma.dish.count(),
    prisma.dishIngredient.count(),
    prisma.partner.count(),
    prisma.region.count({ where: { availability: 'AVAILABLE' } }),
    prisma.deliveryZone.findFirst({
      orderBy: { fee: 'asc' },
      select: { name: true, fee: true },
    }),
  ]).then(
    ([
      regions,
      zones,
      categories,
      produits,
      plats,
      ingredients,
      partenaires,
      regionsOuvertes,
      zoneMoinsChere,
    ]) => ({
      regions,
      zones,
      categories,
      produits,
      plats,
      ingredients,
      partenaires,
      regionsOuvertes,
      zoneMoinsChere,
    }),
  );
}

function Mesure({
  libelle,
  valeur,
  detail,
}: {
  libelle: string;
  valeur: string;
  detail?: string;
}) {
  return (
    <div className="rounded-card border border-border bg-background p-4">
      <dt className="text-xs text-muted-foreground">{libelle}</dt>
      <dd className="font-display text-2xl font-extrabold text-primary">{valeur}</dd>
      {detail ? <dd className="text-xs text-muted-foreground">{detail}</dd> : null}
    </div>
  );
}

/** Squelette affiché pendant la lecture en base. */
export function EtatBaseSquelette() {
  return (
    <div aria-hidden className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {Array.from({ length: 9 }, (_, index) => (
        <div key={index} className="rounded-card h-[88px] border border-border bg-muted" />
      ))}
    </div>
  );
}
