import {
  FORBIDDEN_ORIGIN_MESSAGE,
  isAllowedOrigin,
  jsonResponse,
} from "@/lib/api-request";
import { putDocumentObject } from "@/lib/document-storage";
import { checkRateLimit } from "@/lib/rate-limit";
import { PROJECT_TAG } from "@/lib/project-tag";
import {
  hashDocumentUploadToken,
  verifyDocumentUploadToken,
} from "@/lib/registration-document-crypto";
import { resolveDocumentMimeType } from "@/lib/registration-document-policy";
import { getClientIpFromHeaders } from "@/lib/request";

const UPLOAD_LIMIT = 30;
const UPLOAD_WINDOW_MS = 10 * 60 * 1000;
const MAX_MULTIPART_OVERHEAD_BYTES = 64 * 1024;
const MAX_TOKEN_LENGTH = 2048;

function errorResponse(message, status) {
  return jsonResponse({ ok: false, message }, status);
}

export async function POST(request) {
  if (!isAllowedOrigin(request)) {
    return errorResponse(FORBIDDEN_ORIGIN_MESSAGE, 403);
  }

  const contentType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (contentType !== "multipart/form-data") {
    return errorResponse("ข้อมูลที่ส่งไม่ถูกต้อง", 400);
  }

  const ip = getClientIpFromHeaders(request.headers);
  const rate = checkRateLimit(
    `registration-document-upload:${ip}`,
    UPLOAD_LIMIT,
    UPLOAD_WINDOW_MS,
  );
  if (!rate.allowed) {
    const minutes = Math.max(1, Math.ceil(rate.retryAfterSeconds / 60));
    return jsonResponse(
      {
        ok: false,
        message: `มีการอัปโหลดเอกสารบ่อยเกินไป กรุณาลองใหม่อีกครั้งใน ${minutes} นาที`,
      },
      429,
      { "Retry-After": String(rate.retryAfterSeconds) },
    );
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse("ข้อมูลที่ส่งไม่ถูกต้อง", 400);
  }

  const tokenValue = formData.get("token");
  const token =
    typeof tokenValue === "string" ? tokenValue.trim() : "";
  if (!token || token.length > MAX_TOKEN_LENGTH) {
    return errorResponse("ลิงก์อัปโหลดเอกสารไม่ถูกต้อง กรุณาอัปโหลดใหม่อีกครั้ง", 422);
  }

  const verification = verifyDocumentUploadToken(token, {
    now: new Date(),
    projectTag: PROJECT_TAG,
  });
  if (!verification.ok) {
    if (verification.reason === "unavailable") {
      return errorResponse(
        "ระบบอัปโหลดเอกสารยังไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง",
        503,
      );
    }
    if (verification.reason === "expired") {
      return errorResponse(
        "ลิงก์อัปโหลดเอกสารหมดอายุแล้ว กรุณาอัปโหลดใหม่อีกครั้ง",
        422,
      );
    }
    return errorResponse("ลิงก์อัปโหลดเอกสารไม่ถูกต้อง กรุณาอัปโหลดใหม่อีกครั้ง", 422);
  }

  const document = verification.document;
  const file = formData.get("file");
  if (
    !file ||
    typeof file === "string" ||
    typeof file.arrayBuffer !== "function"
  ) {
    return errorResponse("กรุณาเลือกไฟล์เอกสาร", 422);
  }

  const declaredLength = Number(request.headers.get("content-length"));
  if (
    Number.isFinite(declaredLength) &&
    declaredLength > document.sizeBytes + MAX_MULTIPART_OVERHEAD_BYTES
  ) {
    return errorResponse("ไฟล์เอกสารมีขนาดไม่ตรงกับที่เลือก", 413);
  }

  if (file.size !== document.sizeBytes) {
    return errorResponse("ไฟล์เอกสารมีขนาดไม่ตรงกับที่เลือก กรุณาเลือกไฟล์ใหม่อีกครั้ง", 422);
  }

  const fileName =
    typeof file.name === "string" && file.name
      ? file.name
      : document.fileName;
  if (resolveDocumentMimeType(document.type, fileName) !== document.mimeType) {
    return errorResponse("ชนิดไฟล์ไม่ตรงกับประเภทเอกสาร กรุณาเลือกไฟล์ใหม่อีกครั้ง", 422);
  }

  let bytes;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
  } catch {
    return errorResponse("ไม่สามารถอ่านไฟล์เอกสารได้ กรุณาลองใหม่อีกครั้ง", 400);
  }
  if (bytes.byteLength !== document.sizeBytes) {
    return errorResponse("ไฟล์เอกสารมีขนาดไม่ตรงกับที่เลือก กรุณาเลือกไฟล์ใหม่อีกครั้ง", 422);
  }

  try {
    const uploaded = await putDocumentObject({
      objectKey: document.objectKey,
      projectTag: document.projectTag,
      mimeType: document.mimeType,
      sizeBytes: document.sizeBytes,
      type: document.type,
      uploadTokenHash: hashDocumentUploadToken(token),
      body: bytes,
    });
    if (!uploaded) {
      return errorResponse(
        "ระบบอัปโหลดเอกสารยังไม่พร้อมใช้งาน กรุณาลองใหม่อีกครั้ง",
        503,
      );
    }
  } catch (error) {
    const details = {
      name: error instanceof Error ? error.name : "UnknownError",
    };
    if (error && typeof error === "object") {
      if (typeof error.code === "string") details.code = error.code;
      if (typeof error.$metadata?.httpStatusCode === "number") {
        details.statusCode = error.$metadata.httpStatusCode;
      }
    }
    console.error("[registration-documents] server upload failed", details);
    return errorResponse(
      "อัปโหลดไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
      502,
    );
  }

  return jsonResponse({ ok: true }, 200);
}
