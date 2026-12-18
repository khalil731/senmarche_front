import 'dotenv/config';

import { defineConfig, env } from 'prisma/config';

// Prisma 7 : l'URL de connexion ne vit plus dans schema.prisma mais ici.
// Elle ne sert qu'aux commandes CLI (migrate, db push, studio). À l'exécution,
// le client passe par le driver adapter configuré dans src/lib/prisma.ts.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL'),
    // Base jetable utilisée par `migrate dev` et `migrate diff --from-migrations`
    // pour rejouer l'historique des migrations sans toucher aux données locales.
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL || undefined,
  },
  migrations: {
    seed: 'tsx prisma/seed.ts',
  },
});
