import {
  FORBIDDEN_ORIGIN_MESSAGE,
  isAllowedOrigin,
  jsonResponse,
  readJsonBody,
} from "@/lib/api-request";
import { PROJECT_TAG } from "@/lib/project-tag";
import { verifyEmailConfirmationToken } from "@/lib/registration-service";
import { getClientIpFromHeaders } from "@/lib/request";

const MAX_BODY_BYTES = 4 * 1024;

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

  const result = await verifyEmailConfirmationToken(body.data.token, {
    ip: getClientIpFromHeaders(request.headers),
    projectTag: PROJECT_TAG,
  });

  if (result.ok) {
    return jsonResponse(
      {
        ok: true,
        status: result.status,
        ...(result.referenceCode
          ? { referenceCode: result.referenceCode }
          : {}),
      },
      200,
    );
  }

  const payload = { ok: false, message: result.message };
  if (result.reason) payload.reason = result.reason;
  const headers = {};
  if (
    result.status === 429 &&
    typeof result.retryAfterSeconds === "number"
  ) {
    headers["Retry-After"] = String(
      Math.max(1, Math.ceil(result.retryAfterSeconds)),
    );
  }
  return jsonResponse(payload, result.status, headers);
}
