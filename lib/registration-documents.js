import { randomUUID } from "node:crypto";
import { getDb } from "./db";
import {
  createDocumentDownloadUrl,
  createDocumentUploadUrl,
  deleteDocumentObject,
  headDocumentObject,
  readDocumentObjectPrefix,
} from "./document-storage";
import {
  createDocumentUploadToken,
  decryptStatementPassword,
  encryptStatementPassword,
  hashDocumentUploadToken,
  isStatementPasswordEncryptionConfigured,
  StatementPasswordDecryptionError,
  StatementPasswordEncryptionConfigError,
  verifyDocumentUploadToken,
} from "./registration-document-crypto";
import {
  DOCUMENT_TYPE_META,
  formatFileSize,
  generateDocumentObjectKey,
  isDocumentType,
  MAX_STATEMENT_PASSWORD_LENGTH,
  validatePresignRequest,
} from "./registration-document-policy";
import { validateDocumentSignature } from "./registration-document-signature";
import { PROJECT_TAG, requireProjectTag, resolveProjectTag } from "./project-tag";

export const DOCUMENT_UPLOAD_TOKEN_TTL_MS = 30 * 60 * 1000;
export const DOCUMENT_ORPHAN_MAX_AGE_MS = 24 * 60 * 60 * 1000;

const UPLOAD_SLOTS = [
  { slot: "idCard", type: "ID_CARD" },
  { slot: "statement", type: "STATEMENT" },
];

const REQUIRED_DOCUMENT_MESSAGES = {
  idCard: "กรุณาอัปโหลดรูปบัตรประชาชน",
  statement: "กรุณาอัปโหลด Statement ย้อนหลัง 6 เดือน",
};

function logDocumentError(scope, error) {
  const details = {
    name: error instanceof Error ? error.name : "UnknownError",
  };
  if (error && typeof error === "object") {
    if (typeof error.code === "string") details.code = error.code;
    if (typeof error.$metadata?.httpStatusCode === "number") {
      details.statusCode = error.$metadata.httpStatusCode;
    }
  }
  console.error(scope, details);
}

export async function createDocumentUploadRequest(input, options = {}) {
  const validated = validatePresignRequest(input);
  if (!validated.ok) {
    return { ok: false, status: 422, message: validated.message };
  }

  const projectTag = resolveProjectTag(options.projectTag);
  const now = options.now ?? new Date();
  const objectKey = generateDocumentObjectKey(randomUUID(), projectTag);
  const expiresAt = new Date(
    now.getTime() + (options.ttlMs ?? DOCUMENT_UPLOAD_TOKEN_TTL_MS),
  );

  let uploadToken;
  try {
    uploadToken = createDocumentUploadToken(
      {
        projectTag,
        objectKey,
        type: validated.type,
        fileName: validated.fileName,
        mimeType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
        expiresAt,
      },
      options.env ?? process.env,
    );
  } catch (error) {
    logDocumentError("[registration-documents] upload token sign failed", error);
    return {
      ok: false,
      status: 503,
      message: "ระบบอัปโหลดเอกสารยังไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง",
    };
  }
  const uploadTokenHash = hashDocumentUploadToken(uploadToken);

  let upload;
  try {
    upload = await createDocumentUploadUrl({
      objectKey,
      projectTag,
      mimeType: validated.mimeType,
      sizeBytes: validated.sizeBytes,
      type: validated.type,
      uploadTokenHash,
      env: options.env ?? process.env,
    });
  } catch (error) {
    logDocumentError("[registration-documents] presign failed", error);
    return {
      ok: false,
      status: 503,
      message: "ไม่สามารถเตรียมลิงก์อัปโหลดเอกสารได้ กรุณาลองใหม่อีกครั้ง",
    };
  }
  if (!upload) {
    return {
      ok: false,
      status: 503,
      message: "ระบบอัปโหลดเอกสารยังไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง",
    };
  }

  try {
    await getDb().registrationDocument.create({
      data: {
        projectTag,
        type: validated.type,
        objectKey,
        fileName: validated.fileName,
        mimeType: validated.mimeType,
        sizeBytes: validated.sizeBytes,
        status: "PENDING",
        uploadTokenHash,
        uploadTokenExpiresAt: expiresAt,
      },
    });
  } catch (error) {
    logDocumentError("[registration-documents] upload tracking failed", error);
    return {
      ok: false,
      status: 503,
      message: "ระบบอัปโหลดเอกสารยังไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง",
    };
  }

  return {
    ok: true,
    uploadToken,
    uploadUrl: upload.uploadUrl,
    headers: upload.headers,
    expiresAt: expiresAt.toISOString(),
    expiresInSeconds: upload.expiresInSeconds,
  };
}

async function deleteRejectedObjectBestEffort(objectKey) {
  try {
    await deleteDocumentObject(objectKey);
  } catch (error) {
    logDocumentError("[registration-documents] rejected object delete failed", error);
  }
}

async function verifyStoredDocument(doc) {
  const meta = DOCUMENT_TYPE_META[doc.type];
  const label = meta?.label ?? "เอกสาร";

  let head;
  try {
    head = await headDocumentObject(doc.objectKey);
  } catch (error) {
    logDocumentError("[registration-documents] head failed", error);
    return `ไม่สามารถตรวจสอบไฟล์${label}ได้ กรุณาลองใหม่อีกครั้ง`;
  }

  if (!head?.exists) {
    return `ยังอัปโหลดไฟล์${label}ไม่สำเร็จ กรุณาอัปโหลดใหม่อีกครั้ง`;
  }

  const headMime = String(head.contentType ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  const metadata = head.metadata ?? {};
  const metadataMatches =
    metadata["project-tag"] === doc.projectTag &&
    metadata["doc-type"] === doc.type &&
    metadata["upload-token"] === doc.uploadTokenHash;
  if (
    head.contentLength !== doc.sizeBytes ||
    headMime !== doc.mimeType ||
    !metadataMatches
  ) {
    await deleteRejectedObjectBestEffort(doc.objectKey);
    return `ไฟล์${label}ไม่ผ่านการตรวจสอบขนาดหรือชนิดไฟล์ กรุณาอัปโหลดใหม่อีกครั้ง`;
  }

  let bytes;
  try {
    bytes = await readDocumentObjectPrefix(doc.objectKey, 16384);
  } catch (error) {
    logDocumentError("[registration-documents] read signature failed", error);
    return `ไม่สามารถตรวจสอบไฟล์${label}ได้ กรุณาลองใหม่อีกครั้ง`;
  }

  if (
    !validateDocumentSignature({
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      bytes,
    })
  ) {
    await deleteRejectedObjectBestEffort(doc.objectKey);
    return `ไฟล์${label}ไม่ใช่ไฟล์ที่ถูกต้องตามประเภทที่กำหนด กรุณาอัปโหลดใหม่อีกครั้ง`;
  }

  return null;
}

export async function verifyUploadedDocuments({
  documentTokens,
  statementPassword,
  submissionKey,
  now = new Date(),
  projectTag,
}) {
  const scopeTag = requireProjectTag(projectTag);
  const tokens =
    documentTokens &&
    typeof documentTokens === "object" &&
    !Array.isArray(documentTokens)
      ? documentTokens
      : {};
  const fieldErrors = {};
  const verifiedTokens = [];

  for (const { slot, type } of UPLOAD_SLOTS) {
    const raw = tokens[slot];
    if (typeof raw !== "string" || !raw.trim()) {
      fieldErrors[slot] = REQUIRED_DOCUMENT_MESSAGES[slot];
      continue;
    }
    const token = raw.trim();
    const verification = verifyDocumentUploadToken(token, {
      now,
      projectTag: scopeTag,
    });
    if (!verification.ok) {
      if (verification.reason === "unavailable") {
        return {
          ok: false,
          status: 503,
          message: "ระบบอัปโหลดเอกสารยังไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง",
        };
      }
      if (verification.reason === "expired") {
        fieldErrors[slot] =
          `ลิงก์อัปโหลด${DOCUMENT_TYPE_META[type].label}หมดอายุแล้ว กรุณาอัปโหลดใหม่อีกครั้ง`;
      } else {
        fieldErrors[slot] =
          `ลิงก์อัปโหลด${DOCUMENT_TYPE_META[type].label}ไม่ถูกต้อง กรุณาอัปโหลดใหม่อีกครั้ง`;
      }
      continue;
    }
    if (verification.document.type !== type) {
      fieldErrors[slot] =
        `ประเภทเอกสารในช่อง${DOCUMENT_TYPE_META[type].label}ไม่ถูกต้อง กรุณาอัปโหลดใหม่อีกครั้ง`;
      continue;
    }
    verifiedTokens.push({ slot, type, token, doc: verification.document });
  }

  let normalizedPassword = null;
  if (statementPassword !== undefined && statementPassword !== null) {
    if (typeof statementPassword !== "string") {
      fieldErrors.statementPassword = "รหัสเปิด Statement ไม่ถูกต้อง";
    } else if (statementPassword.length > MAX_STATEMENT_PASSWORD_LENGTH) {
      fieldErrors.statementPassword = `รหัสเปิด Statement ต้องไม่เกิน ${MAX_STATEMENT_PASSWORD_LENGTH} ตัวอักษร`;
    } else if (statementPassword.length > 0) {
      normalizedPassword = statementPassword;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      status: 422,
      message: "กรุณาตรวจสอบเอกสารประกอบการลงทะเบียนและลองอีกครั้ง",
      fieldErrors,
    };
  }

  if (
    normalizedPassword !== null &&
    !isStatementPasswordEncryptionConfigured()
  ) {
    return {
      ok: false,
      status: 503,
      message:
        "ระบบยังไม่พร้อมเก็บรหัสเปิด Statement กรุณาลองใหม่อีกครั้งหรือติดต่อเจ้าหน้าที่",
    };
  }

  const db = getDb();
  const documentsToAttach = [];
  for (const { slot, type, token, doc } of verifiedTokens) {
    const meta = DOCUMENT_TYPE_META[type];
    const tokenHash = hashDocumentUploadToken(token);

    let existing;
    try {
      existing = await db.registrationDocument.findFirst({
        where: { uploadTokenHash: tokenHash, projectTag: scopeTag },
        select: {
          id: true,
          projectTag: true,
          type: true,
          status: true,
          registrationId: true,
          registration: {
            select: {
              id: true,
              projectTag: true,
              submissionKey: true,
            },
          },
        },
      });
    } catch (error) {
      logDocumentError("[registration-documents] lookup failed", error);
      return {
        ok: false,
        status: 500,
        message: "ไม่สามารถตรวจสอบเอกสารได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
      };
    }

    if (existing) {
      if (
        existing.type === type &&
        existing.status === "UPLOADED" &&
        existing.projectTag === scopeTag &&
        existing.registration?.projectTag === scopeTag &&
        typeof submissionKey === "string" &&
        submissionKey &&
        existing.registration?.submissionKey === submissionKey
      ) {
        // Retry of the same submission that already saved these documents.
        continue;
      }
      if (
        existing.type !== type ||
        existing.status !== "PENDING" ||
        existing.registrationId !== null
      ) {
        fieldErrors[slot] =
          `เอกสาร${meta.label}นี้ถูกใช้ไปแล้ว กรุณาอัปโหลดไฟล์ใหม่`;
        continue;
      }
    }

    const verificationError = await verifyStoredDocument({
      projectTag: scopeTag,
      type,
      objectKey: doc.objectKey,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      sizeBytes: doc.sizeBytes,
      uploadTokenHash: tokenHash,
    });
    if (verificationError) {
      fieldErrors[slot] = verificationError;
      continue;
    }

    documentsToAttach.push({
      projectTag: scopeTag,
      type,
      objectKey: doc.objectKey,
      fileName: doc.fileName,
      mimeType: doc.mimeType,
      sizeBytes: doc.sizeBytes,
      uploadTokenHash: tokenHash,
      uploadTokenExpiresAt: doc.expiresAt,
      documentRecordId: existing?.id ?? null,
    });
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      status: 422,
      message: "กรุณาตรวจสอบเอกสารประกอบการลงทะเบียนและลองอีกครั้ง",
      fieldErrors,
    };
  }

  let encryptedPassword = null;
  if (normalizedPassword !== null) {
    try {
      encryptedPassword = encryptStatementPassword(normalizedPassword);
    } catch (error) {
      if (error instanceof StatementPasswordEncryptionConfigError) {
        return {
          ok: false,
          status: 503,
          message:
            "ระบบยังไม่พร้อมเก็บรหัสเปิด Statement กรุณาลองใหม่อีกครั้งหรือติดต่อเจ้าหน้าที่",
        };
      }
      logDocumentError("[registration-documents] password encrypt failed", error);
      return {
        ok: false,
        status: 500,
        message: "ไม่สามารถบันทึกรหัสเปิด Statement ได้ กรุณาลองใหม่อีกครั้ง",
      };
    }
  }

  return {
    ok: true,
    documents: documentsToAttach.map((doc) => ({
      ...doc,
      statementPasswordEncrypted:
        doc.type === "STATEMENT" ? encryptedPassword : null,
    })),
  };
}

export async function getDocumentDownloadLinkForStaff(documentId, params) {
  const { staff, ip } = params;
  if (!staff?.id || !staff?.name) {
    return { ok: false, status: 401, message: "กรุณาเข้าสู่ระบบก่อน" };
  }
  if (typeof documentId !== "string" || !documentId || documentId.length > 64) {
    return { ok: false, status: 404, message: "ไม่พบเอกสาร" };
  }
  const projectTag = resolveProjectTag(params.projectTag);

  const db = getDb();
  let document;
  try {
    document = await db.registrationDocument.findFirst({
      where: {
        id: documentId,
        projectTag,
        registration: { projectTag },
      },
      select: {
        id: true,
        projectTag: true,
        type: true,
        objectKey: true,
        fileName: true,
        mimeType: true,
        sizeBytes: true,
        status: true,
        registrationId: true,
        registration: {
          select: {
            id: true,
            projectTag: true,
            emailConfirmationStatus: true,
          },
        },
      },
    });
  } catch (error) {
    logDocumentError("[registration-documents] download lookup failed", error);
    return {
      ok: false,
      status: 500,
      message: "ไม่สามารถเปิดเอกสารได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  if (
    !document ||
    document.projectTag !== projectTag ||
    document.status !== "UPLOADED" ||
    !document.registration ||
    document.registration.projectTag !== projectTag ||
    document.registration.emailConfirmationStatus !== "CONFIRMED"
  ) {
    return { ok: false, status: 404, message: "ไม่พบเอกสารหรือยังไม่ได้รับสิทธิ์" };
  }

  let link;
  try {
    link = await createDocumentDownloadUrl({
      objectKey: document.objectKey,
      fileName: document.fileName,
      mimeType: document.mimeType,
      expiresInSeconds: 60,
    });
  } catch (error) {
    logDocumentError("[registration-documents] download sign failed", error);
    return {
      ok: false,
      status: 503,
      message: "ไม่สามารถสร้างลิงก์ดาวน์โหลดได้ กรุณาลองใหม่อีกครั้ง",
    };
  }
  if (!link) {
    return {
      ok: false,
      status: 503,
      message: "ระบบจัดเก็บเอกสารยังไม่พร้อมใช้งาน",
    };
  }

  try {
    await db.registrationDocumentAuditLog.create({
      data: {
        documentId: document.id,
        registrationId: document.registration.id,
        staffUserId: staff.id,
        staffName: staff.name,
        action: "DOWNLOAD",
        ipAddress: typeof ip === "string" ? ip.slice(0, 128) : null,
      },
    });
  } catch (error) {
    logDocumentError("[registration-documents] download audit failed", error);
    return {
      ok: false,
      status: 500,
      message: "ไม่สามารถบันทึกการเข้าถึงเอกสารได้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  return { ok: true, downloadUrl: link.downloadUrl };
}

export async function revealStatementPasswordForStaff(documentId, params) {
  const { staff, ip } = params;
  if (!staff?.id || !staff?.name) {
    return { ok: false, status: 401, message: "กรุณาเข้าสู่ระบบก่อน" };
  }
  if (typeof documentId !== "string" || !documentId || documentId.length > 64) {
    return { ok: false, status: 404, message: "ไม่พบเอกสาร" };
  }
  const projectTag = resolveProjectTag(params.projectTag);

  const db = getDb();
  let document;
  try {
    document = await db.registrationDocument.findFirst({
      where: {
        id: documentId,
        projectTag,
        registration: { projectTag },
      },
      select: {
        id: true,
        projectTag: true,
        type: true,
        status: true,
        statementPasswordEncrypted: true,
        registrationId: true,
        registration: {
          select: {
            id: true,
            projectTag: true,
            emailConfirmationStatus: true,
          },
        },
      },
    });
  } catch (error) {
    logDocumentError("[registration-documents] password lookup failed", error);
    return {
      ok: false,
      status: 500,
      message: "ไม่สามารถเปิดข้อมูลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  if (
    !document ||
    document.projectTag !== projectTag ||
    document.type !== "STATEMENT" ||
    document.status !== "UPLOADED" ||
    !document.registration ||
    document.registration.projectTag !== projectTag ||
    document.registration.emailConfirmationStatus !== "CONFIRMED"
  ) {
    return { ok: false, status: 404, message: "ไม่พบเอกสารหรือยังไม่ได้รับสิทธิ์" };
  }

  if (!document.statementPasswordEncrypted) {
    return { ok: true, hasPassword: false, password: null };
  }

  let password;
  try {
    password = decryptStatementPassword(document.statementPasswordEncrypted);
  } catch (error) {
    if (error instanceof StatementPasswordEncryptionConfigError) {
      return {
        ok: false,
        status: 503,
        message: "ระบบถอดรหัส Statement ยังไม่พร้อมใช้งาน",
      };
    }
    if (error instanceof StatementPasswordDecryptionError) {
      return {
        ok: false,
        status: 500,
        message: "ไม่สามารถถอดรหัสรหัสเปิด Statement ได้",
      };
    }
    logDocumentError("[registration-documents] password decrypt failed", error);
    return {
      ok: false,
      status: 500,
      message: "ไม่สามารถถอดรหัสรหัสเปิด Statement ได้",
    };
  }

  try {
    await db.registrationDocumentAuditLog.create({
      data: {
        documentId: document.id,
        registrationId: document.registration.id,
        staffUserId: staff.id,
        staffName: staff.name,
        action: "VIEW_PASSWORD",
        ipAddress: typeof ip === "string" ? ip.slice(0, 128) : null,
      },
    });
  } catch (error) {
    logDocumentError("[registration-documents] password audit failed", error);
    return {
      ok: false,
      status: 500,
      message: "ไม่สามารถบันทึกการเข้าถึงข้อมูลได้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  return { ok: true, hasPassword: true, password };
}

export async function setDocumentReviewStatusForStaff(params) {
  const { documentId, status, reason, staff, ip } = params;
  if (!staff?.id || !staff?.name) {
    return { ok: false, status: 401, message: "กรุณาเข้าสู่ระบบก่อน" };
  }
  if (status !== "UPLOADED" && status !== "REJECTED") {
    return { ok: false, status: 422, message: "สถานะเอกสารไม่ถูกต้อง" };
  }
  if (typeof documentId !== "string" || !documentId || documentId.length > 64) {
    return { ok: false, status: 404, message: "ไม่พบเอกสาร" };
  }
  const trimmedReason = typeof reason === "string" ? reason.trim() : "";
  if (trimmedReason.length > 300) {
    return {
      ok: false,
      status: 422,
      message: "หมายเหตุต้องไม่เกิน 300 ตัวอักษร",
    };
  }

  const projectTag = resolveProjectTag(params.projectTag);
  const db = getDb();
  let document;
  try {
    document = await db.registrationDocument.findFirst({
      where: {
        id: documentId,
        projectTag,
        registration: { projectTag },
      },
      select: {
        id: true,
        projectTag: true,
        status: true,
        registrationId: true,
        registration: {
          select: {
            id: true,
            projectTag: true,
            emailConfirmationStatus: true,
          },
        },
      },
    });
  } catch (error) {
    logDocumentError("[registration-documents] review lookup failed", error);
    return {
      ok: false,
      status: 500,
      message: "ไม่สามารถอัปเดตสถานะเอกสารได้ในขณะนี้",
    };
  }

  if (
    !document ||
    document.projectTag !== projectTag ||
    !document.registration ||
    document.registration.projectTag !== projectTag ||
    document.registration.emailConfirmationStatus !== "CONFIRMED" ||
    !["UPLOADED", "REJECTED"].includes(document.status)
  ) {
    return { ok: false, status: 404, message: "ไม่พบเอกสารหรือยังไม่ได้รับสิทธิ์" };
  }
  if (document.status === status) {
    return { ok: false, status: 422, message: "เอกสารอยู่ในสถานะนี้อยู่แล้ว" };
  }

  try {
    await db.$transaction(async (tx) => {
      const updated = await tx.registrationDocument.updateMany({
        where: {
          id: document.id,
          projectTag,
          status: document.status,
          registrationId: document.registration.id,
        },
        data: {
          status,
          rejectionReason: status === "REJECTED" ? trimmedReason || null : null,
        },
      });
      if (updated.count !== 1) {
        throw new Error("DOCUMENT_STATUS_CONFLICT");
      }
      await tx.registrationDocumentAuditLog.create({
        data: {
          documentId: document.id,
          registrationId: document.registration.id,
          staffUserId: staff.id,
          staffName: staff.name,
          action: status === "REJECTED" ? "REJECT" : "RESTORE",
          ipAddress: typeof ip === "string" ? ip.slice(0, 128) : null,
        },
      });
    });
  } catch (error) {
    logDocumentError("[registration-documents] review update failed", error);
    return {
      ok: false,
      status: 500,
      message: "ไม่สามารถอัปเดตสถานะเอกสารได้ กรุณาลองใหม่อีกครั้ง",
    };
  }

  return { ok: true };
}

export async function cleanupOrphanDocuments({
  now = new Date(),
  maxAgeMs = DOCUMENT_ORPHAN_MAX_AGE_MS,
  projectTag = PROJECT_TAG,
} = {}) {
  const scopeTag = requireProjectTag(projectTag);
  const db = getDb();
  const cutoff = new Date(now.getTime() - maxAgeMs);
  const candidates = await db.registrationDocument.findMany({
    where: {
      projectTag: scopeTag,
      registrationId: null,
      OR: [
        { status: "PENDING", uploadTokenExpiresAt: { lte: now } },
        { status: "PENDING", createdAt: { lt: cutoff } },
        { status: "REJECTED", updatedAt: { lt: cutoff } },
      ],
    },
    select: { id: true, objectKey: true },
    take: 500,
  });

  let deleted = 0;
  let failed = 0;
  for (const candidate of candidates) {
    try {
      await deleteDocumentObject(candidate.objectKey);
      const result = await db.registrationDocument.deleteMany({
        where: {
          id: candidate.id,
          projectTag: scopeTag,
          registrationId: null,
        },
      });
      deleted += result.count;
    } catch (error) {
      failed += 1;
      logDocumentError("[registration-documents] cleanup item failed", error);
    }
  }
  return { scanned: candidates.length, deleted, failed };
}

export function formatDocumentSizeLabel(bytes) {
  return formatFileSize(bytes);
}

export { isDocumentType };
