import 'dotenv/config';

import { defineConfig, env } from 'prisma/config';

// Prisma 7 : l'URL de connexion ne vit plus dans schema.prisma mais ici.
// Elle ne sert qu'aux commandes CLI (migrate, db push, studio). À l'exécution,
// le client passe par le driver adapter configuré dans src/lib/prisma.ts.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL'),
  },
  migrations: {
    seed: 'tsx prisma/seed.ts',
  },
});
