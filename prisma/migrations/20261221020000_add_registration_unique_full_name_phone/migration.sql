-- DropIndex
DROP INDEX "registrations_phone_idx";

-- CreateIndex
CREATE UNIQUE INDEX "registrations_fullName_key" ON "registrations"("fullName");

-- CreateIndex
CREATE UNIQUE INDEX "registrations_phone_key" ON "registrations"("phone");
