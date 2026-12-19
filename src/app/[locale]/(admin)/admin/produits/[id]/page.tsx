import { Info } from '@/components/admin/Info';
import { Photo } from '@/components/media/Photo';
import { PackageOpen as PageIcon } from 'lucide-react';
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
  const acteur = await requireRole(rolesSection('produits'), locale, 'produits');

  const [produit, references, t] = await Promise.all([
    chargerProduitAdmin(id),
    referencesProduit(),
    getTranslations('admin.produit'),
  ]);
  if (!produit) notFound();

  if (acteur.permissions && !acteur.permissions.includes('modifierProduit'))
    return (
      <article className="mx-auto max-w-3xl">
        <header className="adminIntro pageIntro">
          <h1 className="font-display text-3xl font-bold">{produit.name}</h1>
        </header>
        <Photo url={produit.images[0] ?? ''} alt={produit.name} />
        <p>{produit.description}</p>
        <p className="mt-3">
          {produit.price.toLocaleString('fr-FR')} F CFA / {produit.saleUnit} · Stock disponible ·{' '}
          {produit.stock}
        </p>
      </article>
    );
  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {produit.name}
        </h1>
      </header>
      <Info texte="Recherchez une référence, vérifiez les stocks et ouvrez son nom pour modifier la fiche. Retirer un produit le masque de la boutique et conserve les anciennes commandes." />
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitreEdition')}</p>
      <Photo url={produit.images[0] ?? ''} alt={produit.name} />
      <FormulaireProduit
        permissions={acteur.permissions}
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
