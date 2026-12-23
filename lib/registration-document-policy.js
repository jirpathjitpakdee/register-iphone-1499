import { isValidProjectTag, requireProjectTag } from "./project-tag.js";

const PENDING_DOCUMENT_TOKEN_MAX_LENGTH = 2048;
export const DOCUMENT_TOKEN_PATTERN = new RegExp(
  `^v1\\.[A-Za-z0-9_-]{16,${PENDING_DOCUMENT_TOKEN_MAX_LENGTH}}\\.[A-Za-z0-9_-]{43}$`,
);
export const MAX_STATEMENT_PASSWORD_LENGTH = 256;

const MB = 1024 * 1024;

const CREATED_DOCUMENT_OBJECT_PREFIX = "registration-documents";

export const DOCUMENT_TYPE_META = {
  ID_CARD: {
    type: "ID_CARD",
    slot: "idCard",
    label: "รูปบัตรประชาชน",
    description: "รูปถ่ายบัตรประชาชนด้านหน้า (JPG, JPEG หรือ PNG)",
    extensions: ["jpg", "jpeg", "png"],
    maxBytes: 10 * MB,
    maxSizeLabel: "10 MB",
  },
  STATEMENT: {
    type: "STATEMENT",
    slot: "statement",
    label: "Statement",
    description: "Statement ย้อนหลัง 6 เดือน (PDF, XLS, XLSX หรือ CSV)",
    extensions: ["pdf", "xls", "xlsx", "csv"],
    maxBytes: 20 * MB,
    maxSizeLabel: "20 MB",
  },
};

export const DOCUMENT_TYPES = Object.keys(DOCUMENT_TYPE_META);

export const DOCUMENT_STATUS_LABEL = {
  PENDING: "รอตรวจสอบ",
  UPLOADED: "พร้อมใช้งาน",
  REJECTED: "ถูกปฏิเสธ",
};

const MIME_TYPES_BY_EXTENSION = {
  jpg: ["image/jpeg"],
  jpeg: ["image/jpeg"],
  png: ["image/png"],
  pdf: ["application/pdf"],
  xls: ["application/vnd.ms-excel"],
  xlsx: [
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ],
  csv: ["text/csv", "application/csv", "application/vnd.ms-excel", "text/plain"],
};

const CANONICAL_MIME_BY_EXTENSION = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  pdf: "application/pdf",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
};

export function isDocumentType(value) {
  return typeof value === "string" && DOCUMENT_TYPES.includes(value);
}

export function getFileExtension(fileName) {
  if (typeof fileName !== "string") return "";
  const base = fileName.split(/[\\/]/).pop() ?? "";
  const index = base.lastIndexOf(".");
  if (index <= 0 || index === base.length - 1) return "";
  return base.slice(index + 1).trim().toLowerCase();
}

export function isExtensionAllowedForType(type, extension) {
  if (!isDocumentType(type) || typeof extension !== "string") return false;
  return DOCUMENT_TYPE_META[type].extensions.includes(
    extension.toLowerCase(),
  );
}

export function getAllowedMimeTypes(extension) {
  return MIME_TYPES_BY_EXTENSION[String(extension ?? "").toLowerCase()] ?? [];
}

export function getCanonicalMimeType(extension) {
  return CANONICAL_MIME_BY_EXTENSION[String(extension ?? "").toLowerCase()] ?? null;
}

export function resolveDocumentMimeType(type, fileName) {
  const extension = getFileExtension(fileName);
  if (!isExtensionAllowedForType(type, extension)) return null;
  return getCanonicalMimeType(extension);
}

export function validateDocumentSelection(type, { fileName, size }) {
  if (!isDocumentType(type)) {
    return { ok: false, message: "ประเภทเอกสารไม่ถูกต้อง" };
  }
  const meta = DOCUMENT_TYPE_META[type];
  const extension = getFileExtension(fileName);
  if (!isExtensionAllowedForType(type, extension)) {
    return {
      ok: false,
      message: `${meta.label}รองรับเฉพาะไฟล์ ${meta.extensions
        .map((item) => `.${item}`)
        .join(", ")} เท่านั้น`,
    };
  }
  const numericSize = Number(size);
  if (!Number.isInteger(numericSize) || numericSize <= 0) {
    return { ok: false, message: `ไฟล์${meta.label}ว่างหรือไม่ถูกต้อง` };
  }
  if (numericSize > meta.maxBytes) {
    return {
      ok: false,
      message: `ไฟล์${meta.label}ต้องมีขนาดไม่เกิน ${meta.maxSizeLabel}`,
    };
  }
  return {
    ok: true,
    extension,
    mimeType: getCanonicalMimeType(extension),
  };
}

export function validatePresignRequest(input) {
  const raw = input && typeof input === "object" && !Array.isArray(input)
    ? input
    : {};
  const type = typeof raw.type === "string" ? raw.type : "";
  const fileName = typeof raw.fileName === "string" ? raw.fileName : "";
  const mimeType = typeof raw.mimeType === "string" ? raw.mimeType.trim().toLowerCase() : "";
  const size = Number(raw.size);

  if (!isDocumentType(type)) {
    return { ok: false, message: "ประเภทเอกสารไม่ถูกต้อง" };
  }
  if (!fileName.trim() || fileName.length > 255) {
    return { ok: false, message: "ชื่อไฟล์ไม่ถูกต้อง" };
  }
  const selection = validateDocumentSelection(type, { fileName, size });
  if (!selection.ok) return selection;

  const allowedMimes = getAllowedMimeTypes(selection.extension);
  if (!allowedMimes.includes(mimeType)) {
    return {
      ok: false,
      message: "ชนิดไฟล์ไม่ตรงกับนามสกุลไฟล์",
    };
  }

  return {
    ok: true,
    type,
    fileName: sanitizeFileName(fileName),
    sizeBytes: size,
    mimeType: selection.mimeType,
    extension: selection.extension,
  };
}

export function sanitizeFileName(raw) {
  if (typeof raw !== "string") return "document";
  let name = raw.split(/[\\/]/).pop() ?? "";
  name = name
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[<>:"|?*]/g, "_")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^\.+/, "")
    .replace(/\.+$/, "");
  if (!name) return "document";

  const chars = Array.from(name);
  if (chars.length <= 120) return name;
  const extension = getFileExtension(name);
  const suffix = extension ? `.${extension}` : "";
  const maxBaseLength = Math.max(1, 120 - Array.from(suffix).length);
  const base = Array.from(name.slice(0, name.length - suffix.length))
    .slice(0, maxBaseLength)
    .join("");
  return `${base}${suffix}`;
}

export function formatFileSize(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value < 0) return "0 B";
  if (value < 1024) return `${Math.round(value)} B`;
  if (value < MB) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / MB).toFixed(1)} MB`;
}

export function generateDocumentObjectKey(randomId, projectTag) {
  return `${CREATED_DOCUMENT_OBJECT_PREFIX}/${requireProjectTag(projectTag)}/${randomId}`;
}

export function isDocumentObjectKeyAllowed(key, projectTag) {
  if (typeof key !== "string" || !isValidProjectTag(projectTag)) return false;
  const prefix = `${CREATED_DOCUMENT_OBJECT_PREFIX}/${projectTag}/`;
  if (!key.startsWith(prefix) || key.length > 160) return false;
  const suffix = key.slice(prefix.length);
  return suffix.length > 0 && !suffix.includes("/");
}
