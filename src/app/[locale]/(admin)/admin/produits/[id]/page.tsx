import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { FormulaireProduit } from '@/components/admin/FormulaireProduit';
import { rolesSection } from '@/features/admin/navigation';
import { chargerProduitAdmin, referencesProduit } from '@/features/admin/produits';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PageProduitAdmin({
  params,
}: PageProps<'/[locale]/admin/produits/[id]'>) {
  const { locale, id } = await params;
  const acteur = await requireRole(rolesSection('produits'), locale);

  const [produit, references, t] = await Promise.all([
    chargerProduitAdmin(id),
    referencesProduit(),
    getTranslations('admin.produit'),
  ]);
  if (!produit) notFound();

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{produit.name}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitreEdition')}</p>
      <FormulaireProduit
        roles={acteur.roles}
        categories={references.categories}
        partenaires={references.partenaires}
        valeurs={{
          id: produit.id,
          name: produit.name,
          nameWo: produit.nameWo ?? '',
          slug: produit.slug,
          description: produit.description ?? '',
          universe: produit.universe,
          categoryId: produit.categoryId,
          partnerId: produit.partnerId ?? '',
          price: produit.price,
          costPrice: produit.costPrice,
          compareAt: produit.compareAt,
          saleUnit: produit.saleUnit,
          unitWeightG: produit.unitWeightG,
          stock: produit.stock,
          isLocal: produit.isLocal,
          isFeatured: produit.isFeatured,
          isActive: produit.isActive,
          status: produit.status,
          seasonMonths: produit.seasonMonths,
          images: produit.images,
          genderTarget: produit.genderTarget ?? '',
        }}
      />
    </div>
  );
}
