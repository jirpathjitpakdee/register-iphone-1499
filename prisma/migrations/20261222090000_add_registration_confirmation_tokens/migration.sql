-- CreateTable
CREATE TABLE "registration_confirmation_tokens" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registration_confirmation_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "registration_confirmation_tokens_tokenHash_key" ON "registration_confirmation_tokens"("tokenHash");

-- CreateIndex
CREATE INDEX "registration_confirmation_tokens_registrationId_idx" ON "registration_confirmation_tokens"("registrationId");

-- CreateIndex
CREATE INDEX "registration_confirmation_tokens_expiresAt_idx" ON "registration_confirmation_tokens"("expiresAt");

-- AddForeignKey
ALTER TABLE "registration_confirmation_tokens" ADD CONSTRAINT "registration_confirmation_tokens_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve the currently active confirmation token for existing registrations.
INSERT INTO "registration_confirmation_tokens" ("id", "registrationId", "tokenHash", "expiresAt")
SELECT 'migrated_' || "id", "id", "emailConfirmationTokenHash", "emailConfirmationExpiresAt"
FROM "registrations"
WHERE "emailConfirmationTokenHash" IS NOT NULL
  AND "emailConfirmationExpiresAt" IS NOT NULL;
