-- Portée d'une image (tâche 3.21) : le client peut enfin joindre des photos à
-- une réclamation, et ces photos-là ne se servent pas comme une photo de
-- produit. Les images déjà en base sont toutes des photos de catalogue : le
-- défaut `PUBLIC` leur convient et rien n'est à reprendre.

CREATE TYPE "MediaScope" AS ENUM ('PUBLIC', 'RECLAMATION');

ALTER TABLE "MediaAsset"
  ADD COLUMN "scope" "MediaScope" NOT NULL DEFAULT 'PUBLIC';
