-- AlterTable
ALTER TABLE "User" ADD COLUMN     "preferredRegionId" TEXT;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_preferredRegionId_fkey" FOREIGN KEY ("preferredRegionId") REFERENCES "Region"("id") ON DELETE SET NULL ON UPDATE CASCADE;
