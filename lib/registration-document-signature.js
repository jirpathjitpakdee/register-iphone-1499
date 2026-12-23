import { getFileExtension } from "./registration-document-policy";

function startsWithBytes(bytes, signature) {
  if (!bytes || bytes.length < signature.length) return false;
  for (let index = 0; index < signature.length; index += 1) {
    if (bytes[index] !== signature[index]) return false;
  }
  return true;
}

function bytesToLatin1(bytes) {
  let text = "";
  for (let index = 0; index < bytes.length; index += 1) {
    text += String.fromCharCode(bytes[index]);
  }
  return text;
}

function looksLikeText(bytes) {
  if (!bytes || bytes.length === 0) return false;
  let text = null;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    try {
      text = new TextDecoder("windows-874").decode(bytes);
    } catch {
      return false;
    }
  }
  if (text.includes("\u0000")) return false;
  let printable = 0;
  for (const char of text) {
    const code = char.codePointAt(0);
    if (code === 9 || code === 10 || code === 13) {
      printable += 1;
      continue;
    }
    if (code < 32 || code === 127) return false;
    if (char.trim()) printable += 1;
  }
  return printable > 0;
}

export function validateDocumentSignature({ fileName, mimeType, bytes }) {
  const extension = getFileExtension(fileName);
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes ?? []);

  if (extension === "jpg" || extension === "jpeg") {
    return (
      (mimeType === "image/jpeg" || !mimeType) &&
      startsWithBytes(data, [0xff, 0xd8, 0xff])
    );
  }
  if (extension === "png") {
    return (
      (mimeType === "image/png" || !mimeType) &&
      startsWithBytes(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );
  }
  if (extension === "pdf") {
    if (mimeType && mimeType !== "application/pdf") return false;
    const prefix = bytesToLatin1(data.slice(0, 5));
    return prefix === "%PDF-";
  }
  if (extension === "xls") {
    if (mimeType && mimeType !== "application/vnd.ms-excel") return false;
    return startsWithBytes(data, [
      0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1,
    ]);
  }
  if (extension === "xlsx") {
    if (
      mimeType &&
      mimeType !==
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ) {
      return false;
    }
    if (!startsWithBytes(data, [0x50, 0x4b, 0x03, 0x04])) return false;
    const head = bytesToLatin1(data.slice(0, 16384));
    return (
      head.includes("[Content_Types].xml") ||
      head.includes("xl/") ||
      head.includes("spreadsheetml")
    );
  }
  if (extension === "csv") {
    if (
      mimeType &&
      !["text/csv", "application/csv", "text/plain", "application/vnd.ms-excel"].includes(
        mimeType,
      )
    ) {
      return false;
    }
    return looksLikeText(data);
  }
  return false;
}
