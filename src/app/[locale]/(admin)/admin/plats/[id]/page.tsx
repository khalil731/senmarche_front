import { Info } from '@/components/admin/Info';
import { Photo } from '@/components/media/Photo';
import { CookingPot as PageIcon } from 'lucide-react';
import { notFound } from 'next/navigation';

import { getTranslations } from 'next-intl/server';

import { FormulairePlat } from '@/components/admin/FormulairePlat';
import { rolesSection } from '@/features/admin/navigation';
import { chargerPlatAdmin, produitsIngredients } from '@/features/admin/plats';
import { requireRole } from '@/features/auth/roles-serveur';

export const instant = false;

export default async function PagePlatAdmin({ params }: PageProps<'/[locale]/admin/plats/[id]'>) {
  const { locale, id } = await params;
  const acteur = await requireRole(rolesSection('plats'), locale, 'plats');

  const [plat, produits, t] = await Promise.all([
    chargerPlatAdmin(id),
    produitsIngredients(),
    getTranslations('admin.plat'),
  ]);
  if (!plat) notFound();

  if (acteur.permissions && !acteur.permissions.includes('modifierPlat'))
    return (
      <article className="mx-auto max-w-3xl">
        <header className="adminIntro pageIntro">
          <h1 className="font-display text-3xl font-bold">{plat.name}</h1>
        </header>
        <Photo url={plat.image ?? ''} alt={plat.name} />
        <p>{plat.description}</p>
        <h2 className="mt-5 font-bold">Ingrédients par personne</h2>
        <ul className="divide-y divide-border">
          {plat.ingredients.map((i) => (
            <li className="py-2" key={i.productId}>
              {i.product.name} · {i.qtyPerPerson} {i.unit}
              {i.optional ? ' · facultatif' : ''}
            </li>
          ))}
        </ul>
      </article>
    );
  return (
    <div>
      <header className="adminIntro pageIntro">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
          <PageIcon className="pageIcon" aria-hidden />
          {plat.name}
        </h1>
      </header>
      <Info texte="Les quantités sont indiquées pour une personne. Un produit ne peut être ajouté qu’une fois. Les substituts sont les références de remplacement séparées par des virgules." />
      <p className="mt-1 text-sm text-muted-foreground">{t('sousTitreEdition')}</p>
      <Photo url={plat.image ?? ''} alt={plat.name} />
      <FormulairePlat
        permissions={acteur.permissions}
        produits={produits}
        valeurs={{
          id: plat.id,
          name: plat.name,
          nameWo: plat.nameWo ?? '',
          slug: plat.slug,
          description: plat.description ?? '',
          prepMinutes: plat.prepMinutes,
          budgetLevel: plat.budgetLevel,
          audioWo: plat.audioWo ?? '',
          image: plat.image ?? '',
          tags: plat.tags,
          isActive: plat.isActive,
          ingredients: plat.ingredients.map((ingredient) => ({
            productId: ingredient.productId,
            qtyPerPerson: ingredient.qtyPerPerson,
            unit: ingredient.unit,
            substituteSlugs: ingredient.substituteSlugs.join(', '),
            optional: ingredient.optional,
          })),
        }}
      />
    </div>
  );
}
