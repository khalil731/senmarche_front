-- AlterTable
-- Better Auth's database rate limiter requires an `id` column on this table
-- (every table it manages is expected to have one, see @better-auth/core schema-diff).
ALTER TABLE "RateLimit" ADD COLUMN "id" TEXT NOT NULL;

-- AddPrimaryKey
ALTER TABLE "RateLimit" ADD CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("id");
