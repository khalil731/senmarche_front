import { Info } from '@/components/admin/Info';
import { periode, simple } from '@/features/admin/periode';
import {
  Activity,
  Banknote,
  CalendarDays,
  CalendarRange,
  CircleCheck,
  Gauge as PageIcon,
  PackageCheck,
  PackageOpen,
  PackageX,
  ReceiptText,
  ShoppingBasket,
  Truck,
  Undo2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { Bilan } from '@/components/admin/Bilan';
import { getTranslations } from 'next-intl/server';

import { CarteChiffre } from '@/components/admin/CarteChiffre';
import { rolesSection } from '@/features/admin/navigation';
import { bilanVentes, chargerChiffresTableauDeBord } from '@/features/admin/tableau-de-bord';
import { requireRole } from '@/features/auth/roles-serveur';
import { formatFcfa } from '@/lib/money';

export const instant = false;

export default async function PageTableauDeBord({
  params,
  searchParams,
}: PageProps<'/[locale]/admin'>) {
  const { locale } = await params;
  // Le layout garde déjà l'accès au dashboard ; cette page garde le sien, plus
  // étroit : un AGENT saisit des fiches mais ne voit pas le chiffre d'affaires.
  await requireRole(rolesSection('tableauDeBord'), locale, 'tableauDeBord');

  const f = await searchParams;
  const t = await getTranslations('admin');
  let plage;
  try {
    plage = periode(f);
  } catch {
    return (
      <div role="alert" className="rounded-card border border-border bg-background p-5">
        {t('tableauDeBord.erreurPeriode')}{' '}
        <a href={'/' + locale + '/admin'} className="font-semibold underline">
          {t('tableauDeBord.reinitialiser')}
        </a>
      </div>
    );
  }
  const date = (d: Date) =>
    d.toLocaleDateString(locale === 'en' ? 'en-GB' : 'fr-FR', { timeZone: 'UTC' });
  const libelle =
    f.periode === 'tout'
      ? t('tableauDeBord.depuisLancement')
      : date(plage.gte) + ' → ' + date(new Date(+plage.lt - 1));
  const [chiffres, bilan] = await Promise.all([
    chargerChiffresTableauDeBord(plage),
    bilanVentes(plage),
  ]);

  return (
    <div>
      <header className="adminIntro rounded-card px-5 pt-6 pb-14 sm:px-7 sm:pt-7">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {t('sections.tableauDeBord')}
        </h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base">{t('tableauDeBord.sousTitre')}</p>
        <p className="periodeActive mt-4">
          <CalendarDays size={16} aria-hidden />
          {libelle}
        </p>
      </header>

      <form className="filtres filtres--flottant">
        <label>
          {t('tableauDeBord.periode')}
          <select name="periode" defaultValue={simple(f.periode) || 'jour'}>
            <option value="jour">{t('tableauDeBord.periodes.jour')}</option>
            <option value="mois">{t('tableauDeBord.periodes.mois')}</option>
            <option value="an">{t('tableauDeBord.periodes.an')}</option>
            <option value="periode">{t('tableauDeBord.periodes.periode')}</option>
            <option value="tout">{t('tableauDeBord.periodes.tout')}</option>
          </select>
        </label>
        <label>
          {t('tableauDeBord.debut')}
          <input
            type="date"
            name="debut"
            defaultValue={simple(f.debut) || new Date().toISOString().slice(0, 10)}
          />
        </label>
        <label>
          {t('tableauDeBord.fin')}
          <input type="date" name="fin" defaultValue={simple(f.fin)} />
        </label>
        <button>{t('tableauDeBord.appliquer')}</button>
        <a href={'/' + locale + '/admin'}>{t('tableauDeBord.aujourdhui')}</a>
      </form>
      <Info texte={t('tableauDeBord.aide')} />

      <h2 className="titreSection titreSection--admin mt-6">
        <Wallet aria-hidden />
        {t('tableauDeBord.surLaPeriode')}
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <CarteChiffre
          vedette
          icone={Banknote}
          libelle={t('tableauDeBord.chiffreAffaires')}
          valeur={formatFcfa(chiffres.caDuJour)}
        />
        <CarteChiffre
          icone={ReceiptText}
          libelle={t('tableauDeBord.commandesPayees')}
          valeur={String(chiffres.commandesDuJour)}
        />
        <CarteChiffre
          icone={ShoppingBasket}
          libelle={t('tableauDeBord.panierMoyen')}
          valeur={formatFcfa(chiffres.panierMoyenDuJour)}
        />
        <CarteChiffre
          icone={Users}
          libelle={t('tableauDeBord.clientsDistincts')}
          valeur={String(chiffres.clientsDuJour)}
        />
        <CarteChiffre
          icone={UserPlus}
          libelle={t('tableauDeBord.nouveauxClients')}
          valeur={String(bilan.nouveaux)}
        />
        <CarteChiffre
          icone={CircleCheck}
          libelle={t('tableauDeBord.paiementsReussis')}
          valeur={String(bilan.succes)}
        />
      </ul>

      <h2 className="titreSection titreSection--admin mt-9">
        <Activity aria-hidden />
        {t('tableauDeBord.operations')}
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <CarteChiffre
          icone={PackageOpen}
          libelle={t('tableauDeBord.aPreparer')}
          valeur={String(chiffres.aPreparer)}
          lien="/admin/commandes?statut=PAYEE"
          alerte={chiffres.aPreparer > 0}
          mention={chiffres.aPreparer > 0 ? t('tableauDeBord.aTraiter') : undefined}
        />
        <CarteChiffre
          icone={Truck}
          libelle={t('tableauDeBord.enLivraison')}
          valeur={String(chiffres.enLivraison)}
          lien="/admin/commandes?statut=EN_LIVRAISON"
        />
        <CarteChiffre
          icone={PackageCheck}
          libelle={t('tableauDeBord.livreesPeriode')}
          valeur={String(chiffres.livreesDuJour)}
        />
        <CarteChiffre
          icone={PackageX}
          libelle={t('tableauDeBord.ruptures')}
          valeur={String(chiffres.rupturesPubliees)}
          lien="/admin/produits?rupture=1"
          alerte={chiffres.rupturesPubliees > 0}
          mention={chiffres.rupturesPubliees > 0 ? t('tableauDeBord.aTraiter') : undefined}
        />
      </ul>

      <h2 className="titreSection titreSection--admin mt-9">
        <CalendarRange aria-hidden />
        {t('tableauDeBord.trenteJours')}
      </h2>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        <CarteChiffre
          icone={Wallet}
          libelle={t('tableauDeBord.caTrenteJours')}
          valeur={formatFcfa(chiffres.caTrenteJours)}
        />
        <CarteChiffre
          icone={Undo2}
          libelle={t('tableauDeBord.remboursees')}
          valeur={String(chiffres.rembourseesTrenteJours)}
        />
      </ul>

      <Bilan jours={bilan.jours} carte={bilan.carte} />
    </div>
  );
}
