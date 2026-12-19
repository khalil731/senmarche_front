import { Info } from '@/components/admin/Info';
import { CookingPot as PageIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { FormulairePlat } from '@/components/admin/FormulairePlat';
import { rolesSection } from '@/features/admin/navigation';
import { produitsIngredients } from '@/features/admin/plats';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PageNouveauPlat({
  params,
}: PageProps<'/[locale]/admin/plats/nouveau'>) {
  const { locale } = await params;
  const acteur = await requireRole(rolesSection('plats'), locale, 'creerPlat');

  const [produits, t] = await Promise.all([produitsIngredients(), getTranslations('admin.plat')]);

  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {t('nouveau')}
        </h1>
      </header>
      <Info texte="Les quantités sont indiquées pour une personne. Un produit ne peut être ajouté qu’une fois. Les substituts sont les références de remplacement séparées par des virgules." />
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitreCreation')}</p>
      <FormulairePlat
        permissions={acteur.permissions}
        produits={produits}
        valeurs={{
          name: '',
          nameWo: '',
          slug: '',
          description: '',
          prepMinutes: 45,
          budgetLevel: 'economique',
          audioWo: '',
          image: '',
          tags: [],
          isActive: true,
          ingredients: [{ productId: '', qtyPerPerson: 100, unit: 'g', optional: false }],
        }}
      />
    </div>
  );
}
