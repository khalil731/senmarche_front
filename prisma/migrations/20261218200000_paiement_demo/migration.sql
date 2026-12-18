-- Paiement de démonstration (préproduction uniquement, variable PAIEMENT_DEMO=1).
-- Aucun argent ne circule : voir src/features/paiement/demo.ts.
ALTER TYPE "PaymentProvider" ADD VALUE 'DEMO';
