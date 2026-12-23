-- CreateEnum
CREATE TYPE "EmailConfirmationStatus" AS ENUM ('PENDING', 'CONFIRMED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "EmailSendStatus" AS ENUM ('PENDING', 'SENT', 'FAILED');

-- AlterTable
ALTER TABLE "registrations" ADD COLUMN "email" TEXT,
ADD COLUMN "emailConfirmationStatus" "EmailConfirmationStatus",
ADD COLUMN "emailConfirmedAt" TIMESTAMP(3),
ADD COLUMN "emailConfirmationTokenHash" TEXT,
ADD COLUMN "emailConfirmationExpiresAt" TIMESTAMP(3),
ADD COLUMN "confirmationEmailSentAt" TIMESTAMP(3),
ADD COLUMN "confirmationEmailSendStatus" "EmailSendStatus",
ADD COLUMN "confirmationEmailLastAttemptAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "registrations_emailConfirmationTokenHash_key" ON "registrations"("emailConfirmationTokenHash");

-- CreateIndex
CREATE INDEX "registrations_email_idx" ON "registrations"("email");

-- CreateIndex
CREATE INDEX "registrations_emailConfirmationStatus_emailConfirmationExpiresAt_idx" ON "registrations"("emailConfirmationStatus", "emailConfirmationExpiresAt");
