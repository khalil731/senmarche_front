-- Tâches 3.20 (accord de remplacement) et 3.21 (réclamation après livraison).

CREATE TYPE "ReplacementStatus" AS ENUM ('PROPOSE', 'ACCEPTE', 'REFUSE', 'EXPIRE');
CREATE TYPE "ClaimKind" AS ENUM ('MANQUANT', 'ABIME', 'NON_CONFORME');
CREATE TYPE "ClaimStatus" AS ENUM ('DEPOSEE', 'EN_EXAMEN', 'ACCEPTEE', 'REFUSEE');

ALTER TABLE "OrderItem" ADD COLUMN "removedAt" TIMESTAMP(3);

CREATE TABLE "OrderItemReplacement" (
  "id" TEXT NOT NULL,
  "orderItemId" TEXT NOT NULL,
  "productId" TEXT,
  "name" TEXT NOT NULL,
  "unitPrice" INTEGER NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "ReplacementStatus" NOT NULL DEFAULT 'PROPOSE',
  "proposedById" TEXT,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "decidedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "OrderItemReplacement_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "OrderItemReplacement_status_expiresAt_idx"
  ON "OrderItemReplacement"("status", "expiresAt");

ALTER TABLE "OrderItemReplacement"
  ADD CONSTRAINT "OrderItemReplacement_orderItemId_fkey"
  FOREIGN KEY ("orderItemId") REFERENCES "OrderItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "OrderItemReplacement"
  ADD CONSTRAINT "OrderItemReplacement_proposedById_fkey"
  FOREIGN KEY ("proposedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "Claim" (
  "id" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "kind" "ClaimKind" NOT NULL,
  "comment" TEXT NOT NULL,
  "photos" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "status" "ClaimStatus" NOT NULL DEFAULT 'DEPOSEE',
  "resolution" TEXT,
  "decidedById" TEXT,
  "decidedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Claim_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Claim_status_createdAt_idx" ON "Claim"("status", "createdAt");

ALTER TABLE "Claim"
  ADD CONSTRAINT "Claim_orderId_fkey"
  FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Claim"
  ADD CONSTRAINT "Claim_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Claim"
  ADD CONSTRAINT "Claim_decidedById_fkey"
  FOREIGN KEY ("decidedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
