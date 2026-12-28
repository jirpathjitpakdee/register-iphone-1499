import { randomUUID } from "node:crypto";
import { CAMPAIGN, findModelInBrand, getInstallmentOption } from "./catalog";
import {
  buildEmailConfirmationUrl,
  EMAIL_CONFIRMATION_RESEND_COOLDOWN_MS,
  EMAIL_CONFIRMATION_TTL_MS,
  generateEmailConfirmationToken,
  hashEmailConfirmationToken,
} from "./email-confirmation";
import { isValidEmail, normalizeEmail } from "./email";
import { resolveProjectTag } from "./project-tag";
import { checkRateLimit } from "./rate-limit";
import { verifyUploadedDocuments } from "./registration-documents";
import { submissionPayloadMatches } from "./registration-identity";
import {
  consumeEmailConfirmationToken,
  createRegistration,
  DocumentAttachError,
  DuplicateRegistrationError,
  findLatestRegistrationForResend,
  findRegistrationBySubmissionKey,
  issueEmailConfirmationForRegistration,
  markConfirmationEmailSendResult,
  SubmissionKeyConflictError,
} from "./registrations";
import { sendRegistrationConfirmationEmail } from "./send-mail";
import { TURNSTILE_ACTION, verifyTurnstileToken } from "./turnstile/verify";
import { registrationSchema, sanitizeTrackingValue } from "./validation";

export const REGISTRATION_LIMIT = 5;
export const REGISTRATION_WINDOW_MS = 10 * 60 * 1000;
export const RESEND_CONFIRMATION_LIMIT = 3;
export const RESEND_CONFIRMATION_WINDOW_MS = 15 * 60 * 1000;
export const RESEND_CONFIRMATION_EMAIL_LIMIT = 3;
export const RESEND_CONFIRMATION_EMAIL_WINDOW_MS = 60 * 60 * 1000;
export const CONFIRM_TOKEN_LIMIT = 20;
export const CONFIRM_TOKEN_WINDOW_MS = 10 * 60 * 1000;

const SUBMISSION_KEY_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const GENERIC_ERROR_MESSAGE = "ไม่สามารถส่งข้อมูลได้ กรุณาลองใหม่อีกครั้ง";
const VALIDATION_ERROR_MESSAGE = "กรุณาตรวจสอบข้อมูลที่ไฮไลต์แล้วลองอีกครั้ง";
const EMAIL_SEND_FAILED_MESSAGE =
  "บันทึกคำขอลงทะเบียนแล้ว แต่ระบบไม่สามารถส่งอีเมลยืนยันได้ในขณะนี้ กรุณาลองส่งอีกครั้ง หรือขอลิงก์ยืนยันใหม่ที่หน้าต่างยืนยันอีเมล";
const TURNSTILE_FAILED_MESSAGE =
  "การยืนยันความปลอดภัยไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
const RESEND_GENERIC_MESSAGE =
  "หากอีเมลนี้มีรายการที่ยังไม่ยืนยัน ระบบได้ส่งลิงก์ยืนยันใหม่ไปยังอีเมลนั้นแล้ว กรุณาตรวจสอบกล่องจดหมายและโฟลเดอร์สแปม";
const IDENTITY_CONFLICT_MESSAGE =
  "ไม่สามารถใช้ข้อมูลนี้ส่งคำขอลงทะเบียนใหม่ได้ หากคุณเคยลงทะเบียนไว้แล้วและยังไม่ได้รับอีเมลยืนยัน กรุณาขอลิงก์ยืนยันใหม่ หรือติดต่อเจ้าหน้าที่เพื่อช่วยเหลือ";
const SUBMISSION_CONFLICT_MESSAGE =
  "คำขอนี้ไม่ตรงกับรายการที่บันทึกไว้ กรุณาโหลดหน้าใหม่แล้วลองอีกครั้ง";

const REGISTRATION_FIELDS = new Set([
  "fullName",
  "nationalId",
  "phone",
  "email",
  "brand",
  "modelId",
  "packageCode",
  "installmentMonths",
  "branch",
  "privacyConsent",
  "marketingConsent",
  "idCard",
  "statement",
  "statementPassword",
  "documents",
]);

function asString(value) {
  return typeof value === "string" ? value : "";
}

function normalizeInstallmentMonths(value) {
  if (value === undefined || value === null) return undefined;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return undefined;
    if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
      const parsed = Number(trimmed);
      return Number.isFinite(parsed) ? parsed : value;
    }
    return value;
  }
  return value;
}

function hasHoneypotValue(value) {
  if (value === undefined || value === null) return false;
  return String(value).trim() !== "";
}

function errorCode(error) {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = error.code;
    if (typeof code === "string") return code;
  }
  return undefined;
}

function logServerError(scope, error) {
  const errorId = randomUUID();
  const details = {
    errorId,
    code: errorCode(error),
    name: error instanceof Error ? error.name : "UnknownError",
  };
  if (error && typeof error === "object") {
    if (typeof error.command === "string") details.command = error.command;
    if (typeof error.responseCode === "number") {
      details.responseCode = error.responseCode;
    }
    if (typeof error.syscall === "string") details.syscall = error.syscall;
    if (typeof error.hostname === "string") details.hostname = error.hostname;
  }
  console.error(scope, details);
  return errorId;
}

function resolveIp(options) {
  return typeof options.ip === "string" && options.ip.trim()
    ? options.ip.trim().slice(0, 128)
    : "unknown";
}

function fieldErrorsFromZod(error) {
  const fieldErrors = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (
      typeof field === "string" &&
      REGISTRATION_FIELDS.has(field) &&
      !fieldErrors[field]
    ) {
      fieldErrors[field] = issue.message;
    }
  }
  return fieldErrors;
}

function emailSendFailedResult() {
  return {
    ok: false,
    status: 503,
    message: EMAIL_SEND_FAILED_MESSAGE,
    retryable: true,
  };
}

function submissionReplayResult(existing) {
  if (existing.emailConfirmationStatus === "CONFIRMED") {
    return {
      ok: true,
      created: false,
      status: "confirmed",
      referenceCode: existing.referenceCode,
      emailSent: false,
    };
  }
  if (existing.confirmationEmailSendStatus === "SENT") {
    return {
      ok: true,
      created: false,
      status: "pending_confirmation",
      emailSent: true,
      alreadySent: true,
    };
  }
  return emailSendFailedResult();
}

async function sendConfirmationForRegistration({
  registrationId,
  projectTag,
  email,
  token,
  expiresAt,
  siteOrigin,
  sendEmail,
}) {
  const confirmUrl = buildEmailConfirmationUrl(
    token,
    process.env,
    siteOrigin,
  );
  if (!confirmUrl) {
    const configError = new Error("PUBLIC_SITE_URL_NOT_CONFIGURED");
    configError.name = "PublicSiteUrlNotConfiguredError";
    logServerError("[registration] confirmation email failed", configError);
    await markConfirmationEmailSendResult({
      id: registrationId,
      projectTag,
      sent: false,
    }).catch((error) => {
      logServerError(
        "[registration] confirmation send status update failed",
        error,
      );
    });
    return false;
  }

  const sender = sendEmail ?? sendRegistrationConfirmationEmail;
  try {
    await sender({ to: email, confirmUrl, expiresAt });
  } catch (error) {
    logServerError("[registration] confirmation email failed", error);
    await markConfirmationEmailSendResult({
      id: registrationId,
      projectTag,
      sent: false,
    }).catch((statusError) => {
      logServerError(
        "[registration] confirmation send status update failed",
        statusError,
      );
    });
    return false;
  }

  await markConfirmationEmailSendResult({
    id: registrationId,
    projectTag,
    sent: true,
  }).catch((error) => {
    logServerError(
      "[registration] confirmation send status update failed",
      error,
    );
  });
  return true;
}

export async function submitPublicRegistration(input, options = {}) {
  const raw =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};
  // Server-side partition only: raw.projectTag is intentionally ignored.
  const projectTag = resolveProjectTag(options.projectTag);

  if (hasHoneypotValue(raw.website)) {
    return { ok: false, status: 400, message: GENERIC_ERROR_MESSAGE };
  }

  let submissionKey = null;
  if (raw.submissionKey !== undefined && raw.submissionKey !== null) {
    if (typeof raw.submissionKey !== "string") {
      return { ok: false, status: 422, message: GENERIC_ERROR_MESSAGE };
    }
    const trimmedKey = raw.submissionKey.trim();
    if (trimmedKey && !SUBMISSION_KEY_PATTERN.test(trimmedKey)) {
      return { ok: false, status: 422, message: GENERIC_ERROR_MESSAGE };
    }
    submissionKey = trimmedKey || null;
  }

  const ip = resolveIp(options);
  const rate = checkRateLimit(
    `registration:${projectTag}:${ip}`,
    REGISTRATION_LIMIT,
    REGISTRATION_WINDOW_MS,
  );
  if (!rate.allowed) {
    const minutes = Math.max(1, Math.ceil(rate.retryAfterSeconds / 60));
    return {
      ok: false,
      status: 429,
      message: `มีการส่งข้อมูลบ่อยเกินไป กรุณาลองใหม่อีกครั้งใน ${minutes} นาที`,
      retryAfterSeconds: rate.retryAfterSeconds,
    };
  }

  const values = {
    fullName: asString(raw.fullName),
    nationalId: asString(raw.nationalId),
    phone: asString(raw.phone),
    email: asString(raw.email),
    brand: asString(raw.brand),
    modelId: asString(raw.modelId),
    packageCode: asString(raw.packageCode),
    installmentMonths: normalizeInstallmentMonths(raw.installmentMonths),
    branch: raw.branch === null ? undefined : raw.branch,
    privacyConsent: raw.privacyConsent,
    marketingConsent:
      raw.marketingConsent === undefined ? false : raw.marketingConsent,
  };

  const parsed = registrationSchema.safeParse(values);
  if (!parsed.success) {
    return {
      ok: false,
      status: 422,
      message: VALIDATION_ERROR_MESSAGE,
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const data = parsed.data;
  const { brand, model } = findModelInBrand(data.brand, data.modelId);
  if (!brand || !brand.available) {
    return {
      ok: false,
      status: 422,
      message: "กรุณาเลือกความจุที่มีข้อเสนอเปิดลงทะเบียน",
      fieldErrors: { brand: "ความจุนี้ยังไม่มีข้อเสนอที่เปิดลงทะเบียน" },
    };
  }
  if (!model) {
    return {
      ok: false,
      status: 422,
      message: "กรุณาเลือกรุ่นที่เปิดลงทะเบียน",
      fieldErrors: { modelId: "ไม่พบรุ่นที่เลือกในข้อเสนอปัจจุบัน" },
    };
  }
  const selectedPackage = model.packages.find(
    (pkg) => pkg.code === data.packageCode,
  );
  if (!selectedPackage) {
    return {
      ok: false,
      status: 422,
      message: "กรุณาเลือกแพ็กเกจที่เปิดลงทะเบียน",
      fieldErrors: { packageCode: "ไม่พบแพ็กเกจที่เลือกในข้อเสนอปัจจุบัน" },
    };
  }
  const selectedInstallment = getInstallmentOption(
    model,
    data.installmentMonths,
  );
  if (!selectedInstallment) {
    return {
      ok: false,
      status: 422,
      message: "กรุณาเลือกระยะเวลาผ่อนที่เปิดให้เลือกสำหรับข้อเสนอนี้",
      fieldErrors: {
        installmentMonths: "ระยะเวลาผ่อนนี้ไม่เปิดให้เลือกสำหรับข้อเสนอนี้",
      },
    };
  }

  const now = new Date();
  const source = sanitizeTrackingValue(raw.source, "direct");
  const campaignCode = sanitizeTrackingValue(raw.campaignCode, CAMPAIGN.code);
  const registrationInput = {
    fullName: data.fullName,
    nationalId: data.nationalId,
    phone: data.phone,
    email: data.email,
    brand: brand.id,
    model: model.model,
    offerCode: selectedInstallment.offerCode,
    packageCode: selectedPackage.code,
    packageName: selectedPackage.name,
    monthlyPrice: selectedInstallment.monthlyPrice ?? null,
    interestRate: selectedInstallment.interestRate ?? null,
    installmentMonths: selectedInstallment.months,
    downPayment: model.downPayment,
    branch: data.branch,
    source,
    campaignCode,
    consentVersion: CAMPAIGN.privacyVersion,
    consentedAt: now,
    marketingConsent: data.marketingConsent,
    marketingConsentedAt: data.marketingConsent ? now : null,
  };

  if (submissionKey) {
    try {
      const existing = await findRegistrationBySubmissionKey(
        submissionKey,
        projectTag,
      );
      if (existing) {
        if (!submissionPayloadMatches(existing, registrationInput)) {
          return {
            ok: false,
            status: 409,
            code: "submission_conflict",
            message: SUBMISSION_CONFLICT_MESSAGE,
          };
        }
        return submissionReplayResult(existing);
      }
    } catch (error) {
      const errorId = logServerError(
        "[registration] submission lookup failed",
        error,
      );
      return {
        ok: false,
        status: 500,
        message: `ระบบไม่สามารถบันทึกข้อมูลได้ในขณะนี้ กรุณาลองส่งใหม่อีกครั้ง (รหัสอ้างอิงข้อผิดพลาด: ${errorId.slice(0, 8)})`,
        errorId,
      };
    }
  }

  const turnstile = await verifyTurnstileToken(raw.turnstileToken, {
    remoteIp: ip,
    expectedAction: TURNSTILE_ACTION,
  });
  if (!turnstile?.ok) {
    return { ok: false, status: 400, message: TURNSTILE_FAILED_MESSAGE };
  }

  let documentVerification;
  try {
    documentVerification = await verifyUploadedDocuments({
      documentTokens: raw.documentTokens,
      statementPassword: raw.statementPassword,
      submissionKey,
      now,
      projectTag,
    });
  } catch (error) {
    const errorId = logServerError(
      "[registration] document verification failed",
      error,
    );
    return {
      ok: false,
      status: 500,
      message: `ไม่สามารถตรวจสอบเอกสารประกอบการลงทะเบียนได้ในขณะนี้ กรุณาลองส่งใหม่อีกครั้ง (รหัสอ้างอิงข้อผิดพลาด: ${errorId.slice(0, 8)})`,
      errorId,
    };
  }
  if (!documentVerification.ok) return documentVerification;

  const token = generateEmailConfirmationToken();
  const tokenHash = hashEmailConfirmationToken(token);
  const expiresAt = new Date(now.getTime() + EMAIL_CONFIRMATION_TTL_MS);

  try {
    const created = await createRegistration(
      {
        ...registrationInput,
        submissionKey,
        emailConfirmationStatus: "PENDING",
        emailConfirmationTokenHash: tokenHash,
        emailConfirmationExpiresAt: expiresAt,
        confirmationEmailSendStatus: "PENDING",
        confirmationEmailLastAttemptAt: now,
        documents: documentVerification.documents,
      },
      projectTag,
    );

    if (created.created) {
      const sent = await sendConfirmationForRegistration({
        registrationId: created.id,
        projectTag,
        email: data.email,
        token,
        expiresAt,
        siteOrigin: options.siteOrigin,
        sendEmail: options.sendConfirmationEmail,
      });
      if (!sent) return emailSendFailedResult();
      return {
        ok: true,
        created: true,
        status: "pending_confirmation",
        emailSent: true,
      };
    }

    return submissionReplayResult(created);
  } catch (error) {
    if (error instanceof DuplicateRegistrationError) {
      return {
        ok: false,
        status: 409,
        code: "identity_conflict",
        message: IDENTITY_CONFLICT_MESSAGE,
      };
    }

    if (error instanceof SubmissionKeyConflictError) {
      return {
        ok: false,
        status: 409,
        code: "submission_conflict",
        message: SUBMISSION_CONFLICT_MESSAGE,
      };
    }

    if (error instanceof DocumentAttachError) {
      return {
        ok: false,
        status: 422,
        message:
          "เอกสารประกอบการลงทะเบียนไม่พร้อมใช้งาน กรุณาอัปโหลดเอกสารทั้งสองรายการใหม่อีกครั้ง",
        fieldErrors: {
          idCard: "กรุณาอัปโหลดรูปบัตรประชาชนใหม่อีกครั้ง",
          statement: "กรุณาอัปโหลด Statement ย้อนหลัง 6 เดือนใหม่อีกครั้ง",
        },
      };
    }

    const errorId = logServerError("[registration] save failed", error);
    return {
      ok: false,
      status: 500,
      message: `ระบบไม่สามารถบันทึกข้อมูลได้ในขณะนี้ กรุณาลองส่งใหม่อีกครั้ง (รหัสอ้างอิงข้อผิดพลาด: ${errorId.slice(0, 8)})`,
      errorId,
    };
  }
}

export async function verifyEmailConfirmationToken(token, options = {}) {
  const projectTag = resolveProjectTag(options.projectTag);
  const ip = resolveIp(options);
  const rate = checkRateLimit(
    `confirm-email:${ip}`,
    CONFIRM_TOKEN_LIMIT,
    CONFIRM_TOKEN_WINDOW_MS,
  );
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      reason: "rate_limited",
      message: "มีการยืนยันบ่อยเกินไป กรุณาลองใหม่อีกครั้งในอีกไม่กี่นาที",
      retryAfterSeconds: rate.retryAfterSeconds,
    };
  }

  try {
    const result = await consumeEmailConfirmationToken(
      typeof token === "string" ? token.trim() : "",
      options.now ?? new Date(),
      projectTag,
    );
    if (result.status === "confirmed" || result.status === "already_confirmed") {
      return {
        ok: true,
        status: "confirmed",
        ...(result.referenceCode
          ? { referenceCode: result.referenceCode }
          : {}),
      };
    }
    if (result.status === "expired") {
      return {
        ok: false,
        status: 410,
        reason: "expired",
        message: "ลิงก์ยืนยันนี้หมดอายุแล้ว กรุณาขอลิงก์ยืนยันใหม่",
      };
    }
    return {
      ok: false,
      status: 400,
      reason: "invalid",
      message:
        "ลิงก์ยืนยันไม่ถูกต้องหรือไม่สามารถใช้งานได้ กรุณาใช้ลิงก์จากอีเมลฉบับล่าสุดหรือขอลิงก์ยืนยันใหม่",
    };
  } catch (error) {
    const errorId = logServerError("[registration] confirmation failed", error);
    return {
      ok: false,
      status: 500,
      reason: "error",
      message: `ระบบไม่สามารถยืนยันอีเมลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง (รหัสอ้างอิงข้อผิดพลาด: ${errorId.slice(0, 8)})`,
      errorId,
    };
  }
}

export async function resendEmailConfirmation(input, options = {}) {
  const raw =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const projectTag = resolveProjectTag(options.projectTag);

  if (hasHoneypotValue(raw.website)) {
    return { ok: false, status: 400, message: GENERIC_ERROR_MESSAGE };
  }

  const email = normalizeEmail(asString(raw.email));
  if (!email) {
    return {
      ok: false,
      status: 422,
      message: VALIDATION_ERROR_MESSAGE,
      fieldErrors: { email: "กรุณากรอกอีเมล" },
    };
  }
  if (email.length > 254 || !isValidEmail(email)) {
    return {
      ok: false,
      status: 422,
      message: VALIDATION_ERROR_MESSAGE,
      fieldErrors: {
        email: "กรุณากรอกอีเมลให้ถูกต้อง เช่น name@example.com",
      },
    };
  }

  const ip = resolveIp(options);
  const ipRate = checkRateLimit(
    `resend-confirmation:${ip}`,
    RESEND_CONFIRMATION_LIMIT,
    RESEND_CONFIRMATION_WINDOW_MS,
  );
  if (!ipRate.allowed) {
    const minutes = Math.max(1, Math.ceil(ipRate.retryAfterSeconds / 60));
    return {
      ok: false,
      status: 429,
      message: `มีการขอส่งลิงก์ยืนยันบ่อยเกินไป กรุณาลองใหม่อีกครั้งใน ${minutes} นาที`,
      retryAfterSeconds: ipRate.retryAfterSeconds,
    };
  }

  const emailRate = checkRateLimit(
    `resend-confirmation-email:${projectTag}:${hashEmailConfirmationToken(email)}`,
    RESEND_CONFIRMATION_EMAIL_LIMIT,
    RESEND_CONFIRMATION_EMAIL_WINDOW_MS,
  );
  if (!emailRate.allowed) {
    const minutes = Math.max(1, Math.ceil(emailRate.retryAfterSeconds / 60));
    return {
      ok: false,
      status: 429,
      message: `มีการขอส่งลิงก์ยืนยันบ่อยเกินไป กรุณาลองใหม่อีกครั้งใน ${minutes} นาที`,
      retryAfterSeconds: emailRate.retryAfterSeconds,
    };
  }

  const now = new Date();
  try {
    const candidate = await findLatestRegistrationForResend(email, projectTag);
    if (candidate) {
      const lastAttempt = candidate.confirmationEmailLastAttemptAt;
      const cooldownCutoffMs =
        now.getTime() - EMAIL_CONFIRMATION_RESEND_COOLDOWN_MS;
      if (!lastAttempt || lastAttempt.getTime() <= cooldownCutoffMs) {
        const token = generateEmailConfirmationToken();
        const tokenHash = hashEmailConfirmationToken(token);
        const expiresAt = new Date(now.getTime() + EMAIL_CONFIRMATION_TTL_MS);
        const issued = await issueEmailConfirmationForRegistration({
          id: candidate.id,
          tokenHash,
          expiresAt,
          now,
          cooldownBefore: new Date(cooldownCutoffMs),
          projectTag,
        });
        if (issued) {
          await sendConfirmationForRegistration({
            registrationId: candidate.id,
            projectTag,
            email,
            token,
            expiresAt,
            siteOrigin: options.siteOrigin,
            sendEmail: options.sendConfirmationEmail,
          });
        }
      }
    }
    return {
      ok: true,
      status: "accepted",
      message: RESEND_GENERIC_MESSAGE,
    };
  } catch (error) {
    const errorId = logServerError("[registration] resend failed", error);
    return {
      ok: false,
      status: 500,
      message: `ระบบไม่สามารถดำเนินการได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง (รหัสอ้างอิงข้อผิดพลาด: ${errorId.slice(0, 8)})`,
      errorId,
    };
  }
}
