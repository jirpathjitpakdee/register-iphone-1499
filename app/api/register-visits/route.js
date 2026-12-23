import {
  FORBIDDEN_ORIGIN_MESSAGE,
  isAllowedOrigin,
  jsonResponse,
  readJsonBody,
} from "@/lib/api-request";
import { isValidVisitorId, recordRegisterVisit } from "@/lib/register-visits";
import { PROJECT_TAG } from "@/lib/project-tag";
import { getClientIpFromHeaders } from "@/lib/request";
import {
  VISITOR_COOKIE_MAX_AGE_SECONDS,
  VISITOR_COOKIE_NAME,
} from "@/lib/visit-tracking";

const MAX_BODY_BYTES = 4 * 1024;

function readCookie(request, name) {
  const header = request.headers.get("cookie");
  if (!header) return null;

  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }
  return null;
}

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

  const data = body.data;
  const cookieVisitorId = readCookie(request, VISITOR_COOKIE_NAME);
  const result = await recordRegisterVisit(
    {
      visitId: data.visitId,
      entryPoint: data.entryPoint,
      source: data.source,
      campaignCode: data.campaignCode,
    },
    {
      ip: getClientIpFromHeaders(request.headers),
      visitorId: isValidVisitorId(cookieVisitorId)
        ? cookieVisitorId
        : undefined,
      projectTag: PROJECT_TAG,
    },
  );

  if (!result.ok) {
    const headers = {};
    if (
      result.status === 429 &&
      typeof result.retryAfterSeconds === "number"
    ) {
      headers["Retry-After"] = String(
        Math.max(1, Math.ceil(result.retryAfterSeconds)),
      );
    }
    return jsonResponse(
      { ok: false, message: result.message },
      result.status,
      headers,
    );
  }

  const response = jsonResponse(
    { ok: true, duplicate: result.duplicate },
    result.status,
  );
  if (result.isNewVisitor) {
    response.cookies.set(VISITOR_COOKIE_NAME, result.visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: VISITOR_COOKIE_MAX_AGE_SECONDS,
    });
  }
  return response;
}
