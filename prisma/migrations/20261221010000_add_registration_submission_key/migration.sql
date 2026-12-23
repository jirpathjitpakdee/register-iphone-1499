-- AlterTable
ALTER TABLE "registrations" ADD COLUMN "submissionKey" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "registrations_submissionKey_key" ON "registrations"("submissionKey");
