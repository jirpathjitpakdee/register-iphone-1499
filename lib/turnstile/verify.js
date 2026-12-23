export const TURNSTILE_ACTION = "register";
export const TURNSTILE_SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";
export const TURNSTILE_TIMEOUT_MS = 5000;

const MAX_TOKEN_LENGTH = 2048;
const MAX_IP_LENGTH = 128;

function failure(reason) {
  return { ok: false, reason };
}

function resolveRemoteIp(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.toLowerCase() === "unknown") return null;
  return trimmed.slice(0, MAX_IP_LENGTH);
}

export async function verifyTurnstileToken(token, options = {}) {
  if (typeof token !== "string") return failure("missing_token");
  const responseToken = token.trim();
  if (!responseToken || responseToken.length > MAX_TOKEN_LENGTH) {
    return failure("missing_token");
  }

  const secret =
    typeof process.env.TURNSTILE_SECRET_KEY === "string"
      ? process.env.TURNSTILE_SECRET_KEY.trim()
      : "";
  if (!secret) return failure("missing_secret");

  const body = new URLSearchParams();
  body.set("secret", secret);
  body.set("response", responseToken);
  const remoteIp = resolveRemoteIp(options.remoteIp);
  if (remoteIp) body.set("remoteip", remoteIp);

  const timeoutMs =
    Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : TURNSTILE_TIMEOUT_MS;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  let data;
  try {
    const response = await fetch(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!response?.ok) return failure("provider_error");
    try {
      data = await response.json();
    } catch (error) {
      if (controller.signal.aborted || error?.name === "AbortError") {
        return failure("timeout");
      }
      return failure("invalid_response");
    }
  } catch (error) {
    if (controller.signal.aborted || error?.name === "AbortError") {
      return failure("timeout");
    }
    return failure("network_error");
  } finally {
    clearTimeout(timeoutId);
  }

  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return failure("invalid_response");
  }
  if (data.success !== true) return failure("verification_failed");

  if (
    typeof options.expectedAction === "string" &&
    options.expectedAction &&
    data.action !== options.expectedAction
  ) {
    return failure("action_mismatch");
  }

  return { ok: true };
}
