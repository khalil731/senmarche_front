-- Better Auth attend une colonne `id` sur « RateLimit », comme sur « Session »,
-- « Account » et « Verification » : son générateur de tables l'ajoute à tous ses
-- modèles. Sans elle, sa vérification de schéma refuse la connexion à la base et
-- toute lecture de session renvoie une erreur 500.
--
-- La table ne contient que des compteurs anti-abus éphémères, mais on remplit
-- les lignes existantes plutôt que de les jeter : une purge rouvrirait la
-- fenêtre d'envoi de SMS aux numéros déjà limités.
ALTER TABLE "RateLimit" ADD COLUMN "id" TEXT;
UPDATE "RateLimit" SET "id" = gen_random_uuid()::text WHERE "id" IS NULL;
ALTER TABLE "RateLimit" ALTER COLUMN "id" SET NOT NULL;
ALTER TABLE "RateLimit" ADD CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id");
