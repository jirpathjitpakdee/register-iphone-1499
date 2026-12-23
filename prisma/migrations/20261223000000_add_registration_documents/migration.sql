-- CreateEnum
CREATE TYPE "RegistrationDocumentType" AS ENUM ('ID_CARD', 'STATEMENT');

-- CreateEnum
CREATE TYPE "RegistrationDocumentStatus" AS ENUM ('PENDING', 'UPLOADED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RegistrationDocumentAuditAction" AS ENUM ('DOWNLOAD', 'VIEW_PASSWORD', 'REJECT', 'RESTORE');

-- CreateTable
CREATE TABLE "registration_documents" (
    "id" TEXT NOT NULL,
    "registrationId" TEXT,
    "type" "RegistrationDocumentType" NOT NULL,
    "objectKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "status" "RegistrationDocumentStatus" NOT NULL DEFAULT 'PENDING',
    "uploadTokenHash" TEXT,
    "uploadTokenExpiresAt" TIMESTAMP(3),
    "uploadedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "rejectionReason" TEXT,
    "statementPasswordEncrypted" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registration_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registration_document_audit_logs" (
    "id" TEXT NOT NULL,
    "documentId" TEXT,
    "registrationId" TEXT,
    "staffUserId" TEXT,
    "staffName" TEXT NOT NULL,
    "action" "RegistrationDocumentAuditAction" NOT NULL,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "registration_document_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "registration_documents_objectKey_key" ON "registration_documents"("objectKey");

-- CreateIndex
CREATE UNIQUE INDEX "registration_documents_uploadTokenHash_key" ON "registration_documents"("uploadTokenHash");

-- CreateIndex
CREATE INDEX "registration_documents_registrationId_idx" ON "registration_documents"("registrationId");

-- CreateIndex
CREATE INDEX "registration_documents_status_createdAt_idx" ON "registration_documents"("status", "createdAt");

-- CreateIndex
CREATE INDEX "registration_documents_uploadTokenExpiresAt_idx" ON "registration_documents"("uploadTokenExpiresAt");

-- CreateIndex
CREATE INDEX "registration_document_audit_logs_documentId_createdAt_idx" ON "registration_document_audit_logs"("documentId", "createdAt");

-- CreateIndex
CREATE INDEX "registration_document_audit_logs_registrationId_createdAt_idx" ON "registration_document_audit_logs"("registrationId", "createdAt");

-- AddForeignKey
ALTER TABLE "registration_documents" ADD CONSTRAINT "registration_documents_registrationId_fkey" FOREIGN KEY ("registrationId") REFERENCES "registrations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registration_document_audit_logs" ADD CONSTRAINT "registration_document_audit_logs_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "registration_documents"("id") ON DELETE SET NULL ON UPDATE CASCADE;
