import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
const url = new URL(process.env.DATABASE_URL!);
if (url.host !== 'localhost:5433' || url.pathname !== '/sen_marche')
  throw Error('Démo locale uniquement');
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.href }) });
async function seed() {
  for (const [slug, name, genderTarget, price] of [
    ['foulard', 'Foulard wax', 'F', 3500],
    ['portefeuille', 'Porte-cartes cuir', 'M', 6000],
    ['creoles', 'Créoles dorées', 'F', 3000],
    ['bracelet', 'Bracelet perlé', null, 2500],
  ] as const) {
    const categoryId =
      genderTarget === 'M' ? 'maroquinerie' : genderTarget === 'F' ? 'accessoires' : 'bijoux';
    await db.category.upsert({
      where: { slug: categoryId },
      update: {},
      create: {
        id: categoryId,
        slug: categoryId,
        name: categoryId[0].toUpperCase() + categoryId.slice(1),
        universe: 'BEAUTE',
      },
    });
    await db.product.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name,
        genderTarget,
        price,
        categoryId,
        universe: 'BEAUTE',
        saleUnit: 'pièce',
        stock: 20,
        images: ['produits/' + slug + '.jpg'],
        description: 'Collection de démonstration · prix indicatif',
      },
    });
  }
}
seed().finally(() => db.$disconnect());
