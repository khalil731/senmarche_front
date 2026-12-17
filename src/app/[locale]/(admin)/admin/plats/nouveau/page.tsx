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
  await requireRole(rolesSection('plats'), locale);

  const [produits, t] = await Promise.all([
    produitsIngredients(),
    getTranslations('admin.plat'),
  ]);

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{t('nouveau')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitreCreation')}</p>
      <FormulairePlat
        produits={produits}
        valeurs={{
          name: '',
          nameWo: '',
          slug: '',
          description: '',
          prepMinutes: 45,
          budgetLevel: 'economique',
          image: '',
          tags: [],
          isActive: true,
          ingredients: [{ productId: '', qtyPerPerson: 100, unit: 'g', optional: false }],
        }}
      />
    </div>
  );
}
