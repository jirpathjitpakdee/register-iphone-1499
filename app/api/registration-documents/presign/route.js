import {
  FORBIDDEN_ORIGIN_MESSAGE,
  isAllowedOrigin,
  jsonResponse,
  readJsonBody,
} from "@/lib/api-request";
import { checkRateLimit } from "@/lib/rate-limit";
import { PROJECT_TAG } from "@/lib/project-tag";
import { createDocumentUploadRequest } from "@/lib/registration-documents";
import { getClientIpFromHeaders } from "@/lib/request";

const MAX_BODY_BYTES = 4 * 1024;
const PRESIGN_LIMIT = 20;
const PRESIGN_WINDOW_MS = 10 * 60 * 1000;

export async function POST(request) {
  if (!isAllowedOrigin(request)) {
    return jsonResponse(
      { ok: false, message: FORBIDDEN_ORIGIN_MESSAGE },
      403,
    );
  }

  const body = await readJsonBody(request, { maxBytes: MAX_BODY_BYTES });
  if (!body.ok) {
    return jsonResponse({ ok: false, message: body.message }, body.status);
  }

  const ip = getClientIpFromHeaders(request.headers);
  const rate = checkRateLimit(
    `registration-document-presign:${ip}`,
    PRESIGN_LIMIT,
    PRESIGN_WINDOW_MS,
  );
  if (!rate.allowed) {
    const minutes = Math.max(1, Math.ceil(rate.retryAfterSeconds / 60));
    return jsonResponse(
      {
        ok: false,
        message: `มีการขออัปโหลดเอกสารบ่อยเกินไป กรุณาลองใหม่อีกครั้งใน ${minutes} นาที`,
      },
      429,
      { "Retry-After": String(rate.retryAfterSeconds) },
    );
  }

  const result = await createDocumentUploadRequest(body.data, {
    projectTag: PROJECT_TAG,
  });
  if (!result.ok) {
    return jsonResponse({ ok: false, message: result.message }, result.status);
  }

  return jsonResponse(
    {
      ok: true,
      uploadToken: result.uploadToken,
      uploadUrl: result.uploadUrl,
      headers: result.headers,
      expiresAt: result.expiresAt,
    },
    200,
  );
}
