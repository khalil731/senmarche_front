import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { FormulairePlat } from '@/components/admin/FormulairePlat';
import { rolesSection } from '@/features/admin/navigation';
import { chargerPlatAdmin, produitsIngredients } from '@/features/admin/plats';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PagePlatAdmin({ params }: PageProps<'/[locale]/admin/plats/[id]'>) {
  const { locale, id } = await params;
  await requireRole(rolesSection('plats'), locale);

  const [plat, produits, t] = await Promise.all([
    chargerPlatAdmin(id),
    produitsIngredients(),
    getTranslations('admin.plat'),
  ]);
  if (!plat) notFound();

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{plat.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitreEdition')}</p>
      <FormulairePlat
        produits={produits}
        valeurs={{
          id: plat.id,
          name: plat.name,
          nameWo: plat.nameWo ?? '',
          slug: plat.slug,
          description: plat.description ?? '',
          prepMinutes: plat.prepMinutes,
          budgetLevel: plat.budgetLevel,
          image: plat.image ?? '',
          tags: plat.tags,
          isActive: plat.isActive,
          ingredients: plat.ingredients.map((ingredient) => ({
            productId: ingredient.productId,
            qtyPerPerson: ingredient.qtyPerPerson,
            unit: ingredient.unit,
            optional: ingredient.optional,
          })),
        }}
      />
    </div>
  );
}
