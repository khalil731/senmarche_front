import { getTranslations } from 'next-intl/server';

import { CarteChiffre } from '@/components/admin/CarteChiffre';
import { rolesSection } from '@/features/admin/navigation';
import { chargerChiffresTableauDeBord } from '@/features/admin/tableau-de-bord';
import { requireRole } from '@/features/auth/roles-serveur';
import { formatFcfa } from '@/lib/money';

export const instant = false;

export default async function PageTableauDeBord({ params }: PageProps<'/[locale]/admin'>) {
  const { locale } = await params;
  // Le layout garde déjà l'accès au dashboard ; cette page garde le sien, plus
  // étroit : un AGENT saisit des fiches mais ne voit pas le chiffre d'affaires.
  await requireRole(rolesSection('tableauDeBord'), locale);

  const [t, chiffres] = await Promise.all([
    getTranslations('admin'),
    chargerChiffresTableauDeBord(),
  ]);

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
        {t('sections.tableauDeBord')}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">{t('tableauDeBord.sousTitre')}</p>

      <h2 className="mt-7 font-display text-lg font-bold">{t('tableauDeBord.jour')}</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CarteChiffre libelle={t('tableauDeBord.caDuJour')} valeur={formatFcfa(chiffres.caDuJour)} />
        <CarteChiffre
          libelle={t('tableauDeBord.commandesDuJour')}
          valeur={String(chiffres.commandesDuJour)}
        />
        <CarteChiffre
          libelle={t('tableauDeBord.panierMoyen')}
          valeur={formatFcfa(chiffres.panierMoyenDuJour)}
        />
        <CarteChiffre
          libelle={t('tableauDeBord.clientsDuJour')}
          valeur={String(chiffres.clientsDuJour)}
        />
      </ul>

      <h2 className="mt-8 font-display text-lg font-bold">{t('tableauDeBord.operations')}</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CarteChiffre
          libelle={t('tableauDeBord.aPreparer')}
          valeur={String(chiffres.aPreparer)}
          lien="/admin/commandes?statut=PAYEE"
          alerte={chiffres.aPreparer > 0}
        />
        <CarteChiffre
          libelle={t('tableauDeBord.enLivraison')}
          valeur={String(chiffres.enLivraison)}
          lien="/admin/commandes?statut=EN_LIVRAISON"
        />
        <CarteChiffre
          libelle={t('tableauDeBord.livreesDuJour')}
          valeur={String(chiffres.livreesDuJour)}
        />
        <CarteChiffre
          libelle={t('tableauDeBord.ruptures')}
          valeur={String(chiffres.rupturesPubliees)}
          lien="/admin/produits?rupture=1"
          alerte={chiffres.rupturesPubliees > 0}
        />
      </ul>

      <h2 className="mt-8 font-display text-lg font-bold">{t('tableauDeBord.trenteJours')}</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <CarteChiffre
          libelle={t('tableauDeBord.caTrenteJours')}
          valeur={formatFcfa(chiffres.caTrenteJours)}
        />
        <CarteChiffre
          libelle={t('tableauDeBord.remboursees')}
          valeur={String(chiffres.rembourseesTrenteJours)}
        />
      </ul>

      <p className="mt-8 rounded-card border border-border bg-background p-4 text-sm text-muted-foreground">
        {t('tableauDeBord.courbesAVenir')}
      </p>
    </div>
  );
}
