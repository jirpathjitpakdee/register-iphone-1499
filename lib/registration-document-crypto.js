import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import {
  DOCUMENT_TOKEN_PATTERN,
  DOCUMENT_TYPE_META,
  isDocumentObjectKeyAllowed,
  isDocumentType,
  resolveDocumentMimeType,
} from "./registration-document-policy";
import { isValidProjectTag, requireProjectTag } from "./project-tag";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;
const KEY_LENGTH = 32;
const ENCRYPTION_VERSION = "v1";
const AAD = Buffer.from("registration-statement-password:v1", "utf8");

export class StatementPasswordEncryptionConfigError extends Error {
  constructor() {
    super("STATEMENT_PASSWORD_ENCRYPTION_KEY_NOT_CONFIGURED");
    this.name = "StatementPasswordEncryptionConfigError";
  }
}

export class StatementPasswordDecryptionError extends Error {
  constructor() {
    super("STATEMENT_PASSWORD_DECRYPT_FAILED");
    this.name = "StatementPasswordDecryptionError";
  }
}

export class DocumentUploadSigningConfigError extends Error {
  constructor() {
    super("DOCUMENT_UPLOAD_SIGNING_SECRET_NOT_CONFIGURED");
    this.name = "DocumentUploadSigningConfigError";
  }
}

const UPLOAD_TOKEN_VERSION = "v1";
const UPLOAD_TOKEN_SIGNING_CONTEXT = "registration-document-upload-token:v1";

function getUploadTokenSigningKey(env = process.env) {
  const readSecret = (name) => {
    const value = env?.[name];
    return typeof value === "string" ? value.trim() : "";
  };
  const secret =
    readSecret("DOCUMENT_UPLOAD_SIGNING_SECRET") ||
    readSecret("S3_SECRET_ACCESS_KEY");
  if (!secret) throw new DocumentUploadSigningConfigError();
  return createHash("sha256")
    .update(`${UPLOAD_TOKEN_SIGNING_CONTEXT}\0${secret}`, "utf8")
    .digest();
}

function signUploadTokenPayload(payloadSegment, key) {
  return createHmac("sha256", key)
    .update(payloadSegment, "utf8")
    .digest("base64url");
}

export function generateDocumentUploadToken() {
  return randomBytes(32).toString("base64url");
}

export function hashDocumentUploadToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

export function createDocumentUploadToken(input, env = process.env) {
  const payload = {
    g: requireProjectTag(input.projectTag),
    k: input.objectKey,
    t: input.type,
    n: input.fileName,
    m: input.mimeType,
    s: input.sizeBytes,
    e: input.expiresAt.getTime(),
  };
  const payloadSegment = Buffer.from(
    JSON.stringify(payload),
    "utf8",
  ).toString("base64url");
  const signature = signUploadTokenPayload(
    payloadSegment,
    getUploadTokenSigningKey(env),
  );
  return `${UPLOAD_TOKEN_VERSION}.${payloadSegment}.${signature}`;
}

export function verifyDocumentUploadToken(token, options = {}) {
  const { now = new Date(), env = process.env } = options;
  if (!isValidProjectTag(options.projectTag)) {
    return { ok: false, reason: "invalid" };
  }
  const projectTag = options.projectTag;
  if (typeof token !== "string" || !DOCUMENT_TOKEN_PATTERN.test(token)) {
    return { ok: false, reason: "invalid" };
  }
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== UPLOAD_TOKEN_VERSION) {
    return { ok: false, reason: "invalid" };
  }

  let key;
  try {
    key = getUploadTokenSigningKey(env);
  } catch {
    return { ok: false, reason: "unavailable" };
  }
  const expectedSignature = Buffer.from(
    signUploadTokenPayload(parts[1], key),
    "utf8",
  );
  const providedSignature = Buffer.from(parts[2], "utf8");
  if (
    providedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(providedSignature, expectedSignature)
  ) {
    return { ok: false, reason: "invalid" };
  }

  let payload;
  try {
    payload = JSON.parse(
      Buffer.from(parts[1], "base64url").toString("utf8"),
    );
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    !isValidProjectTag(payload.g) ||
    payload.g !== projectTag ||
    !isDocumentObjectKeyAllowed(payload.k, projectTag) ||
    !isDocumentType(payload.t) ||
    typeof payload.n !== "string" ||
    !payload.n.trim() ||
    payload.n.length > 255 ||
    typeof payload.m !== "string" ||
    payload.m !== resolveDocumentMimeType(payload.t, payload.n) ||
    !Number.isInteger(payload.s) ||
    payload.s <= 0 ||
    payload.s > DOCUMENT_TYPE_META[payload.t].maxBytes ||
    !Number.isFinite(payload.e) ||
    payload.e <= 0
  ) {
    return { ok: false, reason: "invalid" };
  }

  const expiresAt = new Date(payload.e);
  if (expiresAt.getTime() <= now.getTime()) {
    return { ok: false, reason: "expired" };
  }

  return {
    ok: true,
    document: {
      projectTag: payload.g,
      objectKey: payload.k,
      type: payload.t,
      fileName: payload.n,
      mimeType: payload.m,
      sizeBytes: payload.s,
      expiresAt,
    },
  };
}

function parseEncryptionKey(raw) {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value) return null;

  if (/^[0-9a-fA-F]{64}$/.test(value)) {
    return Buffer.from(value, "hex");
  }

  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded =
    normalized.length % 4 === 0
      ? normalized
      : normalized + "=".repeat(4 - (normalized.length % 4));
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(padded)) return null;
  const bytes = Buffer.from(padded, "base64");
  return bytes.length === KEY_LENGTH ? bytes : null;
}

function getEncryptionKey(env = process.env) {
  const key = parseEncryptionKey(env?.STATEMENT_PASSWORD_ENCRYPTION_KEY);
  if (!key) throw new StatementPasswordEncryptionConfigError();
  return key;
}

export function isStatementPasswordEncryptionConfigured(env = process.env) {
  return parseEncryptionKey(env?.STATEMENT_PASSWORD_ENCRYPTION_KEY) !== null;
}

export function encryptStatementPassword(password, env = process.env) {
  const key = getEncryptionKey(env);
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  cipher.setAAD(AAD);
  const encrypted = Buffer.concat([
    cipher.update(String(password), "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return [
    ENCRYPTION_VERSION,
    iv.toString("base64url"),
    authTag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptStatementPassword(payload, env = process.env) {
  const key = getEncryptionKey(env);
  if (typeof payload !== "string") throw new StatementPasswordDecryptionError();
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== ENCRYPTION_VERSION) {
    throw new StatementPasswordDecryptionError();
  }
  try {
    const iv = Buffer.from(parts[1], "base64url");
    const authTag = Buffer.from(parts[2], "base64url");
    const encrypted = Buffer.from(parts[3], "base64url");
    if (iv.length !== IV_LENGTH || authTag.length !== AUTH_TAG_LENGTH) {
      throw new StatementPasswordDecryptionError();
    }
    const decipher = createDecipheriv(ALGORITHM, key, iv, {
      authTagLength: AUTH_TAG_LENGTH,
    });
    decipher.setAAD(AAD);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch (error) {
    if (error instanceof StatementPasswordDecryptionError) throw error;
    throw new StatementPasswordDecryptionError();
  }
}
