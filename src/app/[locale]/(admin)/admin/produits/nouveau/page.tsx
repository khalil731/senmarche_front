import { getTranslations } from 'next-intl/server';

import { FormulaireProduit } from '@/components/admin/FormulaireProduit';
import { rolesSection } from '@/features/admin/navigation';
import { referencesProduit } from '@/features/admin/produits';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PageNouveauProduit({
  params,
}: PageProps<'/[locale]/admin/produits/nouveau'>) {
  const { locale } = await params;
  const acteur = await requireRole(rolesSection('produits'), locale);

  const [references, t] = await Promise.all([
    referencesProduit(),
    getTranslations('admin.produit'),
  ]);

  return (
    <div>
      <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{t('nouveau')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitreCreation')}</p>
      <FormulaireProduit
        roles={acteur.roles}
        categories={references.categories}
        partenaires={references.partenaires}
        valeurs={{
          name: '',
          nameWo: '',
          slug: '',
          description: '',
          universe: 'MARCHE',
          categoryId: '',
          partnerId: '',
          price: 0,
          costPrice: null,
          compareAt: null,
          saleUnit: '',
          unitWeightG: null,
          stock: 0,
          isLocal: true,
          isFeatured: false,
          isActive: true,
          // Une fiche neuve n'est pas publique : elle attend une relecture.
          status: 'EN_ATTENTE_VALIDATION',
          seasonMonths: [],
          images: [],
          genderTarget: '',
        }}
      />
    </div>
  );
}
