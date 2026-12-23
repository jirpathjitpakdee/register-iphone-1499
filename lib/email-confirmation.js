import { createHash, randomBytes } from "node:crypto";
import { parseConfiguredHost, resolvePublicSiteHost } from "./host-policy.js";

export const EMAIL_CONFIRMATION_TTL_MS = 30 * 60 * 1000;
export const EMAIL_CONFIRMATION_RESEND_COOLDOWN_MS = 60 * 1000;
export const CONFIRMATION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

export function generateEmailConfirmationToken() {
  return randomBytes(32).toString("base64url");
}

export function hashEmailConfirmationToken(token) {
  return createHash("sha256").update(String(token)).digest("hex");
}

export function isWellFormedConfirmationToken(token) {
  return typeof token === "string" && CONFIRMATION_TOKEN_PATTERN.test(token);
}

function formatHost(host) {
  return host.port ? `${host.hostname}:${host.port}` : host.hostname;
}

export function getPublicSiteOrigin(env = process.env) {
  const host = resolvePublicSiteHost(env);
  if (host) {
    const scheme = env.NODE_ENV === "production" ? "https" : "http";
    return `${scheme}://${formatHost(host)}`;
  }
  if (env.NODE_ENV === "production") return null;

  const portValue = String(env.PORT ?? "").trim();
  const port =
    /^\d{1,5}$/.test(portValue) &&
    Number(portValue) >= 1 &&
    Number(portValue) <= 65535
      ? portValue
      : "3000";
  return `http://localhost:${port}`;
}

function normalizeOrigin(value) {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    if (url.pathname !== "/" && url.pathname !== "") return null;
    if (url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function buildEmailConfirmationUrl(
  token,
  env = process.env,
  fallbackOrigin = null,
) {
  if (!isWellFormedConfirmationToken(token)) return null;
  const origin =
    getPublicSiteOrigin(env) ?? normalizeOrigin(fallbackOrigin);
  if (!origin) return null;
  return `${origin}/register/confirm?token=${encodeURIComponent(token)}`;
}
