-- No minimum order amount (scoping answer 1.2): delivery zones keep their fee,
-- but none of them gates a cart on a floor amount any more.

-- AlterTable
ALTER TABLE "DeliveryZone" ALTER COLUMN "minOrder" SET DEFAULT 0;

-- Existing zones were created with the former 2 000 FCFA default.
UPDATE "DeliveryZone" SET "minOrder" = 0 WHERE "minOrder" <> 0;
