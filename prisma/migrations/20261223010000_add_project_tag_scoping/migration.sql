-- Add projectTag as nullable first so existing rows can be classified safely.
ALTER TABLE "registrations" ADD COLUMN "projectTag" TEXT;
ALTER TABLE "register_visits" ADD COLUMN "projectTag" TEXT;
ALTER TABLE "registration_documents" ADD COLUMN "projectTag" TEXT;

-- Existing rows cannot be attributed reliably from source/campaignCode.
-- Leave them in the shared legacy bucket until an administrator confirms their origin.
UPDATE "registrations"
SET "projectTag" = 'legacy-unclassified'
WHERE "projectTag" IS NULL;

UPDATE "register_visits"
SET "projectTag" = 'legacy-unclassified'
WHERE "projectTag" IS NULL;

UPDATE "registration_documents"
SET "projectTag" = 'legacy-unclassified'
WHERE "projectTag" IS NULL;

-- Fail the migration instead of silently dropping rows if anything is still unclassified.
ALTER TABLE "registrations" ALTER COLUMN "projectTag" SET NOT NULL;
ALTER TABLE "register_visits" ALTER COLUMN "projectTag" SET NOT NULL;
ALTER TABLE "registration_documents" ALTER COLUMN "projectTag" SET NOT NULL;

-- Registrations: replace table-wide identity/submission uniqueness with per-project uniqueness.
DROP INDEX "registrations_submissionKey_key";
DROP INDEX "registrations_fullName_key";
DROP INDEX "registrations_phone_key";
DROP INDEX "registrations_nationalId_key";

CREATE UNIQUE INDEX "registrations_projectTag_submissionKey_key" ON "registrations"("projectTag", "submissionKey");
CREATE UNIQUE INDEX "registrations_projectTag_fullName_key" ON "registrations"("projectTag", "fullName");
CREATE UNIQUE INDEX "registrations_projectTag_phone_key" ON "registrations"("projectTag", "phone");
CREATE UNIQUE INDEX "registrations_projectTag_nationalId_key" ON "registrations"("projectTag", "nationalId");

-- Registrations: scope the main list/filter indexes by projectTag.
DROP INDEX "registrations_createdAt_idx";
DROP INDEX "registrations_status_idx";
DROP INDEX "registrations_brand_idx";
DROP INDEX "registrations_model_idx";
DROP INDEX "registrations_packageCode_idx";
DROP INDEX "registrations_email_idx";
DROP INDEX "registrations_emailConfirmationStatus_emailConfirmationExpiresAt_idx";

CREATE INDEX "registrations_projectTag_createdAt_idx" ON "registrations"("projectTag", "createdAt");
CREATE INDEX "registrations_projectTag_status_idx" ON "registrations"("projectTag", "status");
CREATE INDEX "registrations_projectTag_brand_idx" ON "registrations"("projectTag", "brand");
CREATE INDEX "registrations_projectTag_model_idx" ON "registrations"("projectTag", "model");
CREATE INDEX "registrations_projectTag_packageCode_idx" ON "registrations"("projectTag", "packageCode");
CREATE INDEX "registrations_projectTag_email_idx" ON "registrations"("projectTag", "email");
CREATE INDEX "registrations_projectTag_emailStatus_expiresAt_idx" ON "registrations"("projectTag", "emailConfirmationStatus", "emailConfirmationExpiresAt");

-- Register visits: visit ids are unique per project, and all reporting indexes include projectTag.
DROP INDEX "register_visits_visitId_key";
DROP INDEX "register_visits_visitedAt_idx";
DROP INDEX "register_visits_entryPoint_visitedAt_idx";
DROP INDEX "register_visits_visitorId_visitedAt_idx";

CREATE UNIQUE INDEX "register_visits_projectTag_visitId_key" ON "register_visits"("projectTag", "visitId");
CREATE INDEX "register_visits_projectTag_visitedAt_idx" ON "register_visits"("projectTag", "visitedAt");
CREATE INDEX "register_visits_projectTag_entryPoint_visitedAt_idx" ON "register_visits"("projectTag", "entryPoint", "visitedAt");
CREATE INDEX "register_visits_projectTag_visitorId_visitedAt_idx" ON "register_visits"("projectTag", "visitorId", "visitedAt");

-- Registration documents: keep objectKey/uploadTokenHash globally unique (high-entropy secrets)
-- but scope lookup, review and cleanup indexes by projectTag.
DROP INDEX "registration_documents_registrationId_idx";
DROP INDEX "registration_documents_status_createdAt_idx";
DROP INDEX "registration_documents_uploadTokenExpiresAt_idx";

CREATE INDEX "registration_documents_projectTag_registrationId_idx" ON "registration_documents"("projectTag", "registrationId");
CREATE INDEX "registration_documents_projectTag_status_createdAt_idx" ON "registration_documents"("projectTag", "status", "createdAt");
CREATE INDEX "registration_documents_projectTag_uploadTokenExpiresAt_idx" ON "registration_documents"("projectTag", "uploadTokenExpiresAt");
