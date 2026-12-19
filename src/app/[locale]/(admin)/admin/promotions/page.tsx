import { Info } from '@/components/admin/Info';
import { Tags as PageIcon } from 'lucide-react';
import { Tarifs } from '@/components/admin/Tarifs';
import { getTranslations } from 'next-intl/server';

import { FormulairePromo } from '@/components/admin/FormulairePromo';
import { BasculePromo } from '@/components/admin/BasculePromo';
import { rolesSection } from '@/features/admin/navigation';
import { listerPromotions } from '@/features/admin/promotions';
import { requireRole } from '@/features/auth/roles-serveur';
import { formatFcfa } from '@/lib/money';

export const instant = false;

export default async function PagePromotionsAdmin({
  params,
}: PageProps<'/[locale]/admin/promotions'>) {
  const { locale } = await params;
  const acteur = await requireRole(rolesSection('promotions'), locale, 'promotions');

  const [t, { codes, ventesFlash, produits }] = await Promise.all([
    getTranslations('admin.promotions'),
    listerPromotions(),
  ]);

  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {t('titre')}
        </h1>
      </header>
      <Info texte="Un code est saisi au paiement. Une vente flash applique automatiquement le nouveau prix entre les dates indiquées. Deux ventes flash ne peuvent pas se chevaucher pour un même article." />
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitre')}</p>

      {(!acteur.permissions || acteur.permissions.includes('codePromo')) && (
        <FormulairePromo produits={produits} />
      )}

      <h2 className="mt-8 font-display text-lg font-bold">{t('codesExistants')}</h2>
      {codes.length === 0 ? (
        <p className="mt-3 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucunCode')}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {codes.map((code) => (
            <li
              key={code.id}
              className="grid gap-2 rounded-card border border-border bg-background p-4 sm:grid-cols-[1fr_auto_auto] sm:items-center"
            >
              <span>
                <span className="block font-display font-bold tracking-wide">{code.code}</span>
                <span className="block text-xs text-muted-foreground">
                  {code.percentOff !== null
                    ? t('pourcentage', { valeur: code.percentOff })
                    : t('montant', { valeur: formatFcfa(code.amountOff ?? 0) })}
                  {code.minOrder > 0
                    ? ` · ${t('minimum', { valeur: formatFcfa(code.minOrder) })}`
                    : ''}
                  {code.tierOnly ? ` · ${t('niveau', { niveau: code.tierOnly })}` : ''}
                  {code.userId ? ` · ${t('cible')}` : ''}
                </span>
                <span className="block text-xs text-muted-foreground">
                  {code.startsAt.toISOString().slice(0, 10)} →{' '}
                  {code.endsAt.toISOString().slice(0, 10)} ·{' '}
                  {t('utilisations', {
                    utilisees: code.usedCount,
                    maximum: code.maxUses ?? '∞',
                  })}
                </span>
              </span>
              <span className="text-sm font-semibold">
                {code.active ? t('actif') : t('inactif')}
              </span>
              <p className="text-sm">
                {code.ids.length
                  ? produits
                      .filter((p) => code.ids.includes(p.id))
                      .map((p) => p.name)
                      .join(', ')
                  : 'Tout le catalogue'}
              </p>
              {(!acteur.permissions || acteur.permissions.includes('activerPromo')) && (
                <BasculePromo id={code.id} actif={code.active} />
              )}
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-8 font-display text-lg font-bold">{t('ventesFlash')}</h2>
      {(!acteur.permissions || acteur.permissions.includes('flash')) && (
        <Tarifs produits={produits} />
      )}
      {ventesFlash.length === 0 ? (
        <p className="mt-3 rounded-card border border-border bg-background p-5 text-muted-foreground">
          {t('aucuneVenteFlash')}
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {ventesFlash.map((vente) => (
            <li key={vente.id} className="rounded-card border border-border bg-background p-4">
              <span className="block font-semibold">{vente.title}</span>
              <span className="block text-xs text-muted-foreground">
                {vente.startsAt.toISOString().slice(0, 16).replace('T', ' ')} →{' '}
                {vente.endsAt.toISOString().slice(0, 16).replace('T', ' ')} ·{' '}
                {t('produitsEnVente', { nombre: vente._count.items })}
              </span>
              <p>
                {vente.items
                  .map((i) => produits.find((p) => p.id === i.productId)?.name)
                  .join(', ')}
              </p>
              {(!acteur.permissions || acteur.permissions.includes('flash')) && (
                <Tarifs produits={produits} vente={vente} />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
