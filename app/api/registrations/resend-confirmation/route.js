import {
  FORBIDDEN_ORIGIN_MESSAGE,
  isAllowedOrigin,
  jsonResponse,
  readJsonBody,
} from "@/lib/api-request";
import { getRequestPublicOrigin } from "@/lib/host-policy";
import { PROJECT_TAG } from "@/lib/project-tag";
import { resendEmailConfirmation } from "@/lib/registration-service";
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

  const result = await resendEmailConfirmation(
    {
      email: body.data.email,
      website: body.data.website,
    },
    {
      ip: getClientIpFromHeaders(request.headers),
      siteOrigin: getRequestPublicOrigin(request.headers),
      projectTag: PROJECT_TAG,
    },
  );

  if (!result.ok) {
    const payload = { ok: false, message: result.message };
    if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
      payload.fieldErrors = result.fieldErrors;
    }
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

  return jsonResponse(
    { ok: true, status: "accepted", message: result.message },
    200,
  );
}
