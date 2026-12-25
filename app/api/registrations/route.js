import {
  FORBIDDEN_ORIGIN_MESSAGE,
  isAllowedOrigin,
  jsonResponse,
  readJsonBody,
} from "@/lib/api-request";
import { getRequestPublicOrigin } from "@/lib/host-policy";
import { PROJECT_TAG } from "@/lib/project-tag";
import { submitPublicRegistration } from "@/lib/registration-service";
import { getClientIpFromHeaders } from "@/lib/request";

export async function POST(request) {
  if (!isAllowedOrigin(request)) {
    return jsonResponse(
      { ok: false, message: FORBIDDEN_ORIGIN_MESSAGE },
      403,
    );
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return jsonResponse({ ok: false, message: body.message }, body.status);
  }

  const data = body.data;
  const result = await submitPublicRegistration(
    {
      fullName: data.fullName,
      nationalId: data.nationalId,
      phone: data.phone,
      email: data.email,
      brand: data.brand,
      modelId: data.modelId,
      packageCode: data.packageCode,
      installmentMonths: data.installmentMonths,
      branch: data.branch,
      privacyConsent: data.privacyConsent,
      marketingConsent: data.marketingConsent,
      source: data.source,
      campaignCode: data.campaignCode,
      submissionKey: data.submissionKey,
      website: data.website,
      turnstileToken: data.turnstileToken,
      documentTokens: data.documentTokens,
      statementPassword: data.statementPassword,
    },
    {
      ip: getClientIpFromHeaders(request.headers),
      siteOrigin: getRequestPublicOrigin(request.headers),
      projectTag: PROJECT_TAG,
    },
  );

  if (!result.ok) {
    const payload = { ok: false, message: result.message };
    if (result.code) payload.code = result.code;
    if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
      payload.fieldErrors = result.fieldErrors;
    }
    if (result.retryable) payload.retryable = true;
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

  if (result.status === "confirmed") {
    return jsonResponse(
      {
        ok: true,
        status: "confirmed",
        referenceCode: result.referenceCode,
      },
      200,
    );
  }

  return jsonResponse(
    {
      ok: true,
      status: "pending_confirmation",
      emailSent: true,
    },
    result.created ? 201 : 200,
  );
}
