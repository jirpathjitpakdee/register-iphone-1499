-- AlterTable
ALTER TABLE "registrations" ADD COLUMN "nationalId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "registrations_nationalId_key" ON "registrations"("nationalId");
