-- Modèle partenariat (dépôt-vente) et inscription en ligne des vendeurs / GIE.
-- Voir docs/01_CAHIER_DES_CHARGES.md § 4 bis et docs/04_ARCHITECTURE_TECHNIQUE.md § 11.
--
-- Les colonnes existantes sont RENOMMÉES plutôt que supprimées/recréées, pour ne
-- perdre ni les taux négociés avec les partenaires déjà saisis ni leur validation.

-- CreateEnum
CREATE TYPE "PartnerStatus" AS ENUM ('BROUILLON', 'EN_ATTENTE_VALIDATION', 'COMPLEMENT_DEMANDE', 'VALIDE', 'REFUSE', 'SUSPENDU');

-- CreateEnum
CREATE TYPE "PartnerSource" AS ENUM ('AUTO_INSCRIPTION', 'AGENT', 'ADMIN');

-- CreateEnum
CREATE TYPE "ProductStatus" AS ENUM ('BROUILLON', 'EN_ATTENTE_VALIDATION', 'PUBLIE', 'REFUSE', 'ARCHIVE');

-- AlterTable : Partner — commission (%) prélevée devient marge (%) ajoutée au prix de cession
ALTER TABLE "Partner" RENAME COLUMN "commission" TO "marginRate";

ALTER TABLE "Partner"
  ADD COLUMN "contractAcceptedAt" TIMESTAMP(3),
  ADD COLUMN "contractVersion" TEXT,
  ADD COLUMN "reviewNote" TEXT,
  ADD COLUMN "reviewedAt" TIMESTAMP(3),
  ADD COLUMN "reviewedById" TEXT,
  ADD COLUMN "source" "PartnerSource" NOT NULL DEFAULT 'AGENT',
  ADD COLUMN "status" "PartnerStatus" NOT NULL DEFAULT 'BROUILLON',
  ADD COLUMN "submittedAt" TIMESTAMP(3),
  ADD COLUMN "suspendedAt" TIMESTAMP(3),
  ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Reprise du booléen `approved` : un partenaire déjà validé reste validé,
-- les autres repassent dans la file d'instruction.
UPDATE "Partner" SET "status" = CASE WHEN "approved" THEN 'VALIDE'::"PartnerStatus" ELSE 'EN_ATTENTE_VALIDATION'::"PartnerStatus" END;

ALTER TABLE "Partner" DROP COLUMN "approved";

-- AlterTable : PartnerOrder — on distingue ce que touche le partenaire de la marge Sen Marché
ALTER TABLE "PartnerOrder" RENAME COLUMN "commission" TO "margin";

ALTER TABLE "PartnerOrder" ADD COLUMN "partnerAmount" INTEGER;

UPDATE "PartnerOrder" SET "partnerAmount" = "amount" - "margin" WHERE "partnerAmount" IS NULL;

ALTER TABLE "PartnerOrder" ALTER COLUMN "partnerAmount" SET NOT NULL;

-- AlterTable : OrderItem — prix de cession figé à la commande (base du reversement)
ALTER TABLE "OrderItem" ADD COLUMN "unitCostPrice" INTEGER;

-- AlterTable : Product — prix de cession du partenaire + file de modération.
-- Le catalogue déjà saisi est du catalogue Sen Marché : il reste PUBLIE.
ALTER TABLE "Product"
  ADD COLUMN "costPrice" INTEGER,
  ADD COLUMN "reviewNote" TEXT,
  ADD COLUMN "reviewedAt" TIMESTAMP(3),
  ADD COLUMN "reviewedById" TEXT,
  ADD COLUMN "status" "ProductStatus" NOT NULL DEFAULT 'PUBLIE',
  ADD COLUMN "submittedAt" TIMESTAMP(3),
  ADD COLUMN "submittedById" TEXT;

-- CreateIndex
CREATE INDEX "Partner_status_type_idx" ON "Partner"("status", "type");

-- CreateIndex
CREATE UNIQUE INDEX "PartnerOrder_orderId_partnerId_key" ON "PartnerOrder"("orderId", "partnerId");

-- CreateIndex
CREATE INDEX "Product_status_partnerId_idx" ON "Product"("status", "partnerId");

-- AddForeignKey
ALTER TABLE "Partner" ADD CONSTRAINT "Partner_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_submittedById_fkey" FOREIGN KEY ("submittedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
