-- Tâche 3.22 : exécution réelle des remboursements chez Wave et PayDunya.
-- Avant cette table, seul le statut REMBOURSEE existait : rien ne gardait la
-- trace d'un ordre envoyé au prestataire, donc rien n'empêchait de le renvoyer.

CREATE TYPE "RefundStatus" AS ENUM ('DEMANDE', 'ENVOYE', 'EN_COURS', 'REUSSI', 'ECHEC');

CREATE TABLE "Refund" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "paymentId" TEXT NOT NULL,
    "provider" "PaymentProvider" NOT NULL,
    "amount" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "status" "RefundStatus" NOT NULL DEFAULT 'DEMANDE',
    "providerRef" TEXT,
    "destination" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "rawPayload" JSONB,
    "requestedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "Refund_pkey" PRIMARY KEY ("id")
);

-- Un seul remboursement par paiement : c'est cette contrainte, et non du code,
-- qui empêche un double envoi si deux gestionnaires cliquent en même temps.
CREATE UNIQUE INDEX "Refund_paymentId_key" ON "Refund"("paymentId");

CREATE INDEX "Refund_status_createdAt_idx" ON "Refund"("status", "createdAt");

ALTER TABLE "Refund" ADD CONSTRAINT "Refund_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Refund" ADD CONSTRAINT "Refund_paymentId_fkey"
    FOREIGN KEY ("paymentId") REFERENCES "Payment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Refund" ADD CONSTRAINT "Refund_requestedById_fkey"
    FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
