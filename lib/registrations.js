import { requireStaff } from "./auth";
import { BRANDS } from "./catalog";
import { getDb } from "./db";
import {
  EMAIL_CONFIRMATION_RESEND_COOLDOWN_MS,
  hashEmailConfirmationToken,
  isWellFormedConfirmationToken,
} from "./email-confirmation";
import { isEmailConfirmationStatus } from "./email-status";
import { maskPhone } from "./format";
import { requireProjectTag } from "./project-tag";
import { submissionPayloadMatches } from "./registration-identity";
import {
  isRegistrationStatus,
  REGISTRATION_STATUSES,
} from "./status";
import { normalizeThaiPhone } from "./validation";

const PAGE_SIZE = 20;
const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function bangkokDatePart(date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}${get("month")}${get("day")}`;
}

function generateReferenceCode(now) {
  const randomPart = Array.from({ length: 6 }, () => {
    const index =
      crypto.getRandomValues(new Uint32Array(1))[0] %
      REFERENCE_ALPHABET.length;
    return REFERENCE_ALPHABET[index];
  }).join("");
  return `REG-${bangkokDatePart(now)}-${randomPart}`;
}

export class DuplicateRegistrationError extends Error {
  constructor(fields = []) {
    super("DUPLICATE_REGISTRATION");
    this.name = "DuplicateRegistrationError";
    // Kept for internal diagnostics only; public responses must not reveal
    // which field matched another customer's registration.
    this.fields = fields;
  }
}

export class SubmissionKeyConflictError extends Error {
  constructor() {
    super("SUBMISSION_KEY_CONFLICT");
    this.name = "SubmissionKeyConflictError";
  }
}

export class DocumentAttachError extends Error {
  constructor() {
    super("DOCUMENT_ATTACH_FAILED");
    this.name = "DocumentAttachError";
  }
}

async function attachDocumentsToRegistration(tx, params) {
  const { registrationId, documents, now, projectTag } = params;
  if (!Array.isArray(documents) || documents.length === 0) return;
  for (const document of documents) {
    const statementPasswordEncrypted =
      document.type === "STATEMENT"
        ? (document.statementPasswordEncrypted ?? null)
        : null;

    // Files uploaded through presign have a pending, unattached tracking row.
    // Attach that row instead of creating a duplicate document record.
    if (document.documentRecordId || document.uploadTokenHash) {
      const updated = await tx.registrationDocument.updateMany({
        where: {
          ...(document.documentRecordId
            ? { id: document.documentRecordId }
            : { uploadTokenHash: document.uploadTokenHash }),
          projectTag,
          registrationId: null,
        },
        data: {
          registrationId,
          status: "UPLOADED",
          uploadedAt: now,
          verifiedAt: now,
          rejectionReason: null,
          statementPasswordEncrypted,
        },
      });
      if (updated.count === 1) continue;
    }

    await tx.registrationDocument.create({
      data: {
        projectTag,
        registrationId,
        type: document.type,
        objectKey: document.objectKey,
        fileName: document.fileName,
        mimeType: document.mimeType,
        sizeBytes: document.sizeBytes,
        status: "UPLOADED",
        uploadTokenHash: document.uploadTokenHash ?? null,
        uploadTokenExpiresAt: document.uploadTokenExpiresAt ?? null,
        uploadedAt: now,
        verifiedAt: now,
        rejectionReason: null,
        statementPasswordEncrypted,
      },
    });
  }
}

async function findIdentityConflicts(db, input, projectTag) {
  const or = [{ phone: input.phone }, { fullName: input.fullName }];
  if (input.nationalId) or.push({ nationalId: input.nationalId });
  return db.registration.findMany({
    where: { projectTag, OR: or },
    select: { id: true },
  });
}

async function findDuplicateIdentityFields(db, input, projectTag) {
  const conflicts = await db.registration.findMany({
    where: {
      projectTag,
      OR: [
        { phone: input.phone },
        { fullName: input.fullName },
        ...(input.nationalId ? [{ nationalId: input.nationalId }] : []),
      ],
    },
    select: {
      fullName: true,
      nationalId: true,
      phone: true,
    },
  });
  const fields = [];
  for (const record of conflicts) {
    if (record.fullName === input.fullName && !fields.includes("fullName")) {
      fields.push("fullName");
    }
    if (
      input.nationalId &&
      record.nationalId === input.nationalId &&
      !fields.includes("nationalId")
    ) {
      fields.push("nationalId");
    }
    if (record.phone === input.phone && !fields.includes("phone")) {
      fields.push("phone");
    }
  }
  return fields;
}


export const SUBMISSION_REPLAY_SELECT = {
  id: true,
  projectTag: true,
  referenceCode: true,
  emailConfirmationStatus: true,
  emailConfirmationExpiresAt: true,
  confirmationEmailSendStatus: true,
  confirmationEmailLastAttemptAt: true,
  fullName: true,
  nationalId: true,
  phone: true,
  email: true,
  brand: true,
  model: true,
  offerCode: true,
  packageCode: true,
  interestRate: true,
  installmentMonths: true,
  branch: true,
  source: true,
  campaignCode: true,
  marketingConsent: true,
};

export async function findRegistrationBySubmissionKey(
  submissionKey,
  projectTag,
  db = getDb(),
) {
  const scopeTag = requireProjectTag(projectTag);
  if (typeof submissionKey !== "string" || !submissionKey) return null;
  return db.registration.findFirst({
    where: { projectTag: scopeTag, submissionKey },
    select: SUBMISSION_REPLAY_SELECT,
  });
}

function isUniqueConstraintError(error) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function isDocumentUniqueConstraintError(error) {
  if (!isUniqueConstraintError(error)) return false;
  const target = error?.meta?.target;
  const raw = Array.isArray(target) ? target.join(" ") : String(target ?? "");
  const normalized = `${raw} ${error instanceof Error ? error.message : ""}`
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return (
    normalized.includes("uploadtokenhash") || normalized.includes("objectkey")
  );
}

function duplicateFieldsFromUniqueError(error) {
  const target = error?.meta?.target;
  const raw = Array.isArray(target) ? target.join(" ") : String(target ?? "");
  const normalized = `${raw} ${error instanceof Error ? error.message : ""}`
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const fields = [];
  if (normalized.includes("fullname")) fields.push("fullName");
  if (normalized.includes("nationalid")) fields.push("nationalId");
  if (normalized.includes("phone")) fields.push("phone");
  return fields;
}

function replayExistingSubmission(existing, input) {
  if (
    existing.projectTag !== input.projectTag ||
    !submissionPayloadMatches(existing, input)
  ) {
    throw new SubmissionKeyConflictError();
  }
  return { ...existing, created: false, replayed: true };
}

async function recordConfirmationToken(
  db,
  registrationId,
  tokenHash,
  expiresAt,
) {
  if (!registrationId || !tokenHash || !expiresAt) return;
  if (typeof db?.$executeRaw !== "function") return;
  await db.$executeRaw`
    INSERT INTO "registration_confirmation_tokens"
      ("id", "registrationId", "tokenHash", "expiresAt")
    VALUES
      (${crypto.randomUUID()}, ${registrationId}, ${tokenHash}, ${expiresAt})
    ON CONFLICT ("tokenHash") DO NOTHING
  `;
}

async function findConfirmationToken(db, tokenHash, projectTag) {
  if (typeof db?.registrationConfirmationToken?.findFirst !== "function") {
    return null;
  }
  const row = await db.registrationConfirmationToken.findFirst({
    where: {
      tokenHash,
      registration: { projectTag },
    },
    select: { registrationId: true, expiresAt: true },
  });
  if (!row) return null;
  return {
    registrationId: row.registrationId,
    expiresAt: row.expiresAt,
  };
}

export async function createRegistration(input, projectTag) {
  const scopeTag = requireProjectTag(projectTag);
  const scopedInput = { ...input, projectTag: scopeTag };
  const db = getDb();

  if (scopedInput.submissionKey) {
    const existing = await findRegistrationBySubmissionKey(
      scopedInput.submissionKey,
      scopeTag,
      db,
    );
    if (existing) return replayExistingSubmission(existing, scopedInput);
  }

  for (let attempt = 0; attempt < 5; attempt += 1) {
    if (attempt > 0 && scopedInput.submissionKey) {
      const existing = await findRegistrationBySubmissionKey(
        scopedInput.submissionKey,
        scopeTag,
        db,
      );
      if (existing) return replayExistingSubmission(existing, scopedInput);
    }
    const now = new Date();
    const referenceCode = generateReferenceCode(now);
    try {
      return await db.$transaction(async (tx) => {
        if (scopedInput.submissionKey) {
          const existing = await findRegistrationBySubmissionKey(
            scopedInput.submissionKey,
            scopeTag,
            tx,
          );
          if (existing) return replayExistingSubmission(existing, scopedInput);
        }

        const conflicts = await findIdentityConflicts(tx, scopedInput, scopeTag);
        if (conflicts.length > 0) {
          throw new DuplicateRegistrationError();
        }

        const registration = await tx.registration.create({
          data: {
            projectTag: scopeTag,
            referenceCode,
            submissionKey: scopedInput.submissionKey ?? null,
            fullName: scopedInput.fullName,
            nationalId: scopedInput.nationalId ?? null,
            phone: scopedInput.phone,
            email: scopedInput.email ?? null,
            brand: scopedInput.brand,
            model: scopedInput.model,
            offerCode: scopedInput.offerCode,
            packageCode: scopedInput.packageCode,
            packageName: scopedInput.packageName,
            monthlyPrice: scopedInput.monthlyPrice,
            interestRate: scopedInput.interestRate ?? null,
            installmentMonths: scopedInput.installmentMonths,
            downPayment: scopedInput.downPayment,
            branch: scopedInput.branch ?? null,
            status: "NEW",
            source: scopedInput.source,
            campaignCode: scopedInput.campaignCode,
            consentVersion: scopedInput.consentVersion,
            consentedAt: scopedInput.consentedAt,
            marketingConsent: scopedInput.marketingConsent,
            marketingConsentedAt: scopedInput.marketingConsentedAt,
            emailConfirmationStatus: scopedInput.emailConfirmationStatus ?? null,
            emailConfirmationTokenHash:
              scopedInput.emailConfirmationTokenHash ?? null,
            emailConfirmationExpiresAt:
              scopedInput.emailConfirmationExpiresAt ?? null,
            confirmationEmailSendStatus:
              scopedInput.confirmationEmailSendStatus ?? null,
            confirmationEmailLastAttemptAt:
              scopedInput.confirmationEmailLastAttemptAt ?? null,
          },
          select: { id: true, referenceCode: true, projectTag: true },
        });

        await tx.registrationStatusHistory.create({
          data: {
            registrationId: registration.id,
            oldStatus: null,
            newStatus: "NEW",
            changedById: null,
            changedByName: "ระบบ",
            note: "สร้างรายการจากการลงทะเบียนออนไลน์",
          },
        });

        await recordConfirmationToken(
          tx,
          registration.id,
          scopedInput.emailConfirmationTokenHash,
          scopedInput.emailConfirmationExpiresAt,
        );

        await attachDocumentsToRegistration(tx, {
          registrationId: registration.id,
          documents: scopedInput.documents,
          now,
          projectTag: scopeTag,
        });

        return { ...registration, created: true };
      });
    } catch (error) {
      if (error instanceof DuplicateRegistrationError) throw error;
      if (error instanceof SubmissionKeyConflictError) throw error;
      if (error instanceof DocumentAttachError) throw error;
      if (isUniqueConstraintError(error)) {
        if (isDocumentUniqueConstraintError(error)) {
          throw new DocumentAttachError();
        }
        // A concurrent retry may have created the same submission already.
        if (scopedInput.submissionKey) {
          const existing = await findRegistrationBySubmissionKey(
            scopedInput.submissionKey,
            scopeTag,
            db,
          );
          if (existing) return replayExistingSubmission(existing, scopedInput);
        }

        const duplicateFields = duplicateFieldsFromUniqueError(error);
        if (duplicateFields.length > 0) {
          throw new DuplicateRegistrationError(duplicateFields);
        }

        // Fallback when the driver does not expose the constraint target.
        const fallbackFields = await findDuplicateIdentityFields(
          db,
          scopedInput,
          scopeTag,
        );
        if (fallbackFields.length > 0) {
          throw new DuplicateRegistrationError(fallbackFields);
        }

        if (attempt < 4) continue;
      }
      throw error;
    }
  }

  throw new Error("REFERENCE_CODE_GENERATION_FAILED");
}


export async function expireStaleEmailConfirmations(
  db,
  projectTag,
  now = new Date(),
) {
  const scopeTag = requireProjectTag(projectTag);
  await db.registration.updateMany({
    where: {
      projectTag: scopeTag,
      emailConfirmationStatus: "PENDING",
      emailConfirmationExpiresAt: { not: null, lte: now },
    },
    data: {
      emailConfirmationStatus: "EXPIRED",
    },
  });
}


export async function issueEmailConfirmationForRegistration({
  id,
  tokenHash,
  expiresAt,
  now = new Date(),
  cooldownBefore,
  projectTag,
}) {
  const scopeTag = requireProjectTag(projectTag);
  const cutoff =
    cooldownBefore ??
    new Date(now.getTime() - EMAIL_CONFIRMATION_RESEND_COOLDOWN_MS);
  return getDb().$transaction(async (tx) => {
    const current = await tx.registration.findFirst({
      where: { id, projectTag: scopeTag },
      select: {
        emailConfirmationTokenHash: true,
        emailConfirmationExpiresAt: true,
      },
    });
    if (!current) return false;

    const updated = await tx.registration.updateMany({
      where: {
        id,
        projectTag: scopeTag,
        emailConfirmationStatus: { in: ["PENDING", "EXPIRED"] },
        OR: [
          { confirmationEmailLastAttemptAt: null },
          { confirmationEmailLastAttemptAt: { lte: cutoff } },
        ],
      },
      data: {
        emailConfirmationStatus: "PENDING",
        emailConfirmedAt: null,
        emailConfirmationTokenHash: tokenHash,
        emailConfirmationExpiresAt: expiresAt,
        confirmationEmailSendStatus: "PENDING",
        confirmationEmailLastAttemptAt: now,
      },
    });
    if (updated.count !== 1) return false;

    await recordConfirmationToken(
      tx,
      id,
      current.emailConfirmationTokenHash,
      current.emailConfirmationExpiresAt,
    );
    await recordConfirmationToken(tx, id, tokenHash, expiresAt);
    return true;
  });
}

export async function markConfirmationEmailSendResult({
  id,
  sent,
  at = new Date(),
  projectTag,
}) {
  const scopeTag = requireProjectTag(projectTag);
  await getDb().registration.updateMany({
    where: { id, projectTag: scopeTag },
    data: {
      confirmationEmailSendStatus: sent ? "SENT" : "FAILED",
      confirmationEmailSentAt: sent ? at : null,
      confirmationEmailLastAttemptAt: at,
    },
  });
}

export async function findLatestRegistrationForResend(email, projectTag) {
  const scopeTag = requireProjectTag(projectTag);
  return getDb().registration.findFirst({
    where: {
      projectTag: scopeTag,
      email,
      emailConfirmationStatus: { in: ["PENDING", "EXPIRED"] },
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      emailConfirmationStatus: true,
      confirmationEmailLastAttemptAt: true,
    },
  });
}


export async function consumeEmailConfirmationToken(
  rawToken,
  now = new Date(),
  projectTag,
) {
  const scopeTag = requireProjectTag(projectTag);
  if (!isWellFormedConfirmationToken(rawToken)) {
    return { status: "invalid" };
  }
  const tokenHash = hashEmailConfirmationToken(rawToken);
  const db = getDb();

  return db.$transaction(async (tx) => {
    const tokenEntry = await findConfirmationToken(tx, tokenHash, scopeTag);
    let registrationId = tokenEntry?.registrationId ?? null;
    let tokenExpiresAt = tokenEntry?.expiresAt ?? null;

    if (!registrationId) {
      const legacy = await tx.registration.findFirst({
        where: { emailConfirmationTokenHash: tokenHash, projectTag: scopeTag },
        select: { id: true, emailConfirmationExpiresAt: true },
      });
      if (!legacy) return { status: "invalid" };
      registrationId = legacy.id;
      tokenExpiresAt = legacy.emailConfirmationExpiresAt;
    }

    const record = await tx.registration.findFirst({
      where: { id: registrationId, projectTag: scopeTag },
      select: {
        id: true,
        referenceCode: true,
        emailConfirmationStatus: true,
        emailConfirmationExpiresAt: true,
      },
    });
    if (!record) return { status: "invalid" };

    if (record.emailConfirmationStatus === "CONFIRMED") {
      // Keep confirmed links idempotent: re-opening or re-submitting a used
      // link should lead back to the success page with the same reference code.
      return {
        status: "confirmed",
        referenceCode: record.referenceCode,
        alreadyConfirmed: true,
      };
    }
    if (record.emailConfirmationStatus === "EXPIRED") {
      return { status: "expired" };
    }
    if (record.emailConfirmationStatus !== "PENDING") {
      return { status: "invalid" };
    }

    if (!tokenExpiresAt || tokenExpiresAt <= now) {
      // Only expire the registration itself once the latest token has expired.
      // Older links from resends may expire earlier while a newer link works.
      if (
        !record.emailConfirmationExpiresAt ||
        record.emailConfirmationExpiresAt <= now
      ) {
        await tx.registration.updateMany({
          where: {
            id: record.id,
            projectTag: scopeTag,
            emailConfirmationStatus: "PENDING",
          },
          data: {
            emailConfirmationStatus: "EXPIRED",
          },
        });
        const latest = await tx.registration.findFirst({
          where: { id: record.id, projectTag: scopeTag },
          select: { emailConfirmationStatus: true, referenceCode: true },
        });
        if (latest?.emailConfirmationStatus === "CONFIRMED") {
          return {
            status: "confirmed",
            referenceCode: latest.referenceCode,
            alreadyConfirmed: true,
          };
        }
      }
      return { status: "expired" };
    }

    const updated = await tx.registration.updateMany({
      where: {
        id: record.id,
        projectTag: scopeTag,
        emailConfirmationStatus: "PENDING",
      },
      data: {
        emailConfirmationStatus: "CONFIRMED",
        emailConfirmedAt: now,
      },
    });
    if (updated.count === 1) {
      return { status: "confirmed", referenceCode: record.referenceCode };
    }

    const latest = await tx.registration.findFirst({
      where: { id: record.id, projectTag: scopeTag },
      select: { emailConfirmationStatus: true, referenceCode: true },
    });
    if (latest?.emailConfirmationStatus === "CONFIRMED") {
      return {
        status: "confirmed",
        referenceCode: latest.referenceCode,
        alreadyConfirmed: true,
      };
    }
    return { status: "invalid" };
  });
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseBangkokDate(value, endOfDay) {
  if (!DATE_PATTERN.test(value)) return null;
  const suffix = endOfDay ? "T23:59:59.999+07:00" : "T00:00:00.000+07:00";
  const date = new Date(`${value}${suffix}`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseAdminListSearchParams(raw) {
  const pick = (key, maxLength) => {
    const value = raw[key];
    const first = Array.isArray(value) ? value[0] : value;
    return typeof first === "string" ? first.trim().slice(0, maxLength) : "";
  };

  const pageNumber = Number.parseInt(pick("page", 6), 10);

  return {
    q: pick("q", 80),
    status: pick("status", 20),
    emailStatus: pick("emailStatus", 20),
    brand: pick("brand", 30),
    model: pick("model", 80),
    packageCode: pick("packageCode", 64),
    dateFrom: pick("dateFrom", 10),
    dateTo: pick("dateTo", 10),
    page: Number.isFinite(pageNumber) && pageNumber > 0 ? pageNumber : 1,
  };
}

export async function listRegistrations(filters, projectTag) {
  const scopeTag = requireProjectTag(projectTag);
  await requireStaff();
  const where = { projectTag: scopeTag };
  const and = [];

  const q = filters.q?.trim().slice(0, 80) ?? "";
  if (q) {
    const or = [
      { referenceCode: { contains: q, mode: "insensitive" } },
      { fullName: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
    ];
    const normalizedPhone = normalizeThaiPhone(q);
    const digits = q.replace(/\D/g, "");
    if (normalizedPhone) {
      or.push({ phone: { contains: normalizedPhone } });
    } else if (digits.length >= 3) {
      or.push({ phone: { contains: digits } });
    }
    and.push({ OR: or });
  }

  if (filters.status && isRegistrationStatus(filters.status)) {
    where.status = filters.status;
  }
  if (
    filters.emailStatus &&
    isEmailConfirmationStatus(filters.emailStatus)
  ) {
    where.emailConfirmationStatus = filters.emailStatus;
  }
  if (filters.brand) {
    const validBrand = BRANDS.some((brand) => brand.id === filters.brand);
    if (validBrand) where.brand = filters.brand;
  }
  if (filters.model) {
    const maxModelLength = 80;
    if (filters.model.length <= maxModelLength) where.model = filters.model;
  }
  if (filters.packageCode) {
    if (filters.packageCode.length <= 64) {
      where.packageCode = filters.packageCode;
    }
  }

  const from = filters.dateFrom
    ? parseBangkokDate(filters.dateFrom, false)
    : null;
  const to = filters.dateTo ? parseBangkokDate(filters.dateTo, true) : null;
  if (from || to) {
    where.createdAt = {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    };
  }

  if (and.length > 0) where.AND = and;

  const pageSize = PAGE_SIZE;
  const requestedPage =
    Number.isFinite(filters.page) && (filters.page ?? 0) > 0
      ? Math.floor(filters.page)
      : 1;

  const db = getDb();
  await expireStaleEmailConfirmations(db, scopeTag);
  const [total, rows] = await Promise.all([
    db.registration.count({ where }),
    db.registration.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (requestedPage - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        referenceCode: true,
        fullName: true,
        phone: true,
        brand: true,
        model: true,
        packageName: true,
        status: true,
        emailConfirmationStatus: true,
        emailConfirmedAt: true,
        emailConfirmationExpiresAt: true,
        createdAt: true,
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    items: rows.map((row) => ({
      id: row.id,
      referenceCode: row.referenceCode,
      fullName: row.fullName,
      phoneMasked: maskPhone(row.phone),
      brand: row.brand,
      model: row.model,
      packageName: row.packageName,
      status: row.status,
      emailConfirmationStatus: row.emailConfirmationStatus,
      emailConfirmedAt: row.emailConfirmedAt,
      emailConfirmationExpiresAt: row.emailConfirmationExpiresAt,
      createdAt: row.createdAt,
    })),
    total,
    page: requestedPage,
    pageSize,
    totalPages,
  };
}

export async function getRegistrationDetail(id, projectTag) {
  const scopeTag = requireProjectTag(projectTag);
  await requireStaff();
  if (!id || id.length > 64) return null;

  const db = getDb();
  await expireStaleEmailConfirmations(db, scopeTag);

  const registration = await db.registration.findFirst({
    where: { id, projectTag: scopeTag },
    select: {
      id: true,
      projectTag: true,
      referenceCode: true,
      fullName: true,
      nationalId: true,
      phone: true,
      email: true,
      emailConfirmationStatus: true,
      emailConfirmedAt: true,
      emailConfirmationExpiresAt: true,
      confirmationEmailSentAt: true,
      confirmationEmailSendStatus: true,
      confirmationEmailLastAttemptAt: true,
      brand: true,
      model: true,
      offerCode: true,
      storage: true,
      color: true,
      packageCode: true,
      packageName: true,
      monthlyPrice: true,
      interestRate: true,
      installmentMonths: true,
      downPayment: true,
      branch: true,
      status: true,
      source: true,
      campaignCode: true,
      consentVersion: true,
      consentedAt: true,
      marketingConsent: true,
      marketingConsentedAt: true,
      createdAt: true,
      updatedAt: true,
      statusHistory: {
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          oldStatus: true,
          newStatus: true,
          changedByName: true,
          note: true,
          createdAt: true,
        },
      },
      documents: {
        where: { projectTag: scopeTag },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          type: true,
          fileName: true,
          mimeType: true,
          sizeBytes: true,
          status: true,
          uploadedAt: true,
          verifiedAt: true,
          rejectionReason: true,
          createdAt: true,
          statementPasswordEncrypted: true,
        },
      },
    },
  });

  if (!registration || registration.projectTag !== scopeTag) return null;

  const documentsUnlocked =
    registration.emailConfirmationStatus === "CONFIRMED";
  const { documents: registrationDocuments, ...rest } = registration;
  const documents = documentsUnlocked
    ? registrationDocuments.map((document) => {
        const { statementPasswordEncrypted, ...metadata } = document;
        return {
          ...metadata,
          hasStatementPassword: Boolean(statementPasswordEncrypted),
        };
      })
    : [];

  return {
    ...rest,
    history: registration.statusHistory,
    documents,
    documentsLocked: !documentsUnlocked,
  };
}

export class StatusConflictError extends Error {
  constructor() {
    super("STATUS_CONFLICT");
    this.name = "StatusConflictError";
  }
}

export async function changeRegistrationStatus(params) {
  const { registrationId, nextStatus, staff, note } = params;
  const scopeTag = requireProjectTag(params.projectTag);
  const db = getDb();

  const current = await db.registration.findFirst({
    where: { id: registrationId, projectTag: scopeTag },
    select: { id: true, status: true },
  });
  if (!current) {
    throw new Error("REGISTRATION_NOT_FOUND");
  }
  if (current.status === nextStatus) {
    throw new Error("STATUS_UNCHANGED");
  }

  await db.$transaction(async (tx) => {
    const updated = await tx.registration.updateMany({
      where: {
        id: registrationId,
        projectTag: scopeTag,
        status: current.status,
      },
      data: { status: nextStatus },
    });
    if (updated.count !== 1) {
      throw new StatusConflictError();
    }
    await tx.registrationStatusHistory.create({
      data: {
        registrationId,
        oldStatus: current.status,
        newStatus: nextStatus,
        changedById: staff.id,
        changedByName: staff.name,
        note,
      },
    });
  });

  return { previousStatus: current.status };
}

export { REGISTRATION_STATUSES };
