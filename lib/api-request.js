import { NextResponse } from "next/server";
import {
  getSchemeFromHeaders,
  parseHost,
  resolvePublicSiteHost,
} from "./host-policy";

const DEFAULT_MAX_BODY_BYTES = 16 * 1024;

const INVALID_BODY_MESSAGE = "ข้อมูลที่ส่งไม่ถูกต้อง";
const OVERSIZED_BODY_MESSAGE = "ข้อมูลที่ส่งมีขนาดใหญ่เกินกำหนด";
const INVALID_CONTENT_TYPE_MESSAGE =
  "กรุณาส่งข้อมูลในรูปแบบ JSON (Content-Type: application/json)";
const FORBIDDEN_ORIGIN_MESSAGE = "ไม่อนุญาตให้ส่งข้อมูลจากแหล่งนี้";

export function jsonResponse(body, status, headers = {}) {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
    },
  });
}

function normalizeOrigin(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

function buildOrigin(scheme, host) {
  if (!host) return null;
  const port = host.port ? `:${host.port}` : "";
  return normalizeOrigin(`${scheme}://${host.hostname}${port}`);
}

function getRequestScheme(request) {
  let fallback = "http";
  try {
    const protocol = new URL(request.url).protocol;
    fallback = protocol === "https:" ? "https" : "http";
  } catch {
    // Keep the http fallback for malformed request URLs.
  }
  return getSchemeFromHeaders(request.headers, fallback);
}

export function isAllowedOrigin(request) {
  const originHeader = request.headers.get("origin");
  if (!originHeader) return true;

  const origin = normalizeOrigin(originHeader);
  if (!origin) return false;

  const candidates = new Set();
  const requestOrigin = normalizeOrigin(request.url);
  if (requestOrigin) candidates.add(requestOrigin);

  const scheme = getRequestScheme(request);

  const headerOrigin = buildOrigin(
    scheme,
    parseHost(request.headers.get("host") ?? ""),
  );
  if (headerOrigin) candidates.add(headerOrigin);

  const publicHost = resolvePublicSiteHost(process.env);
  if (publicHost) {
    const publicScheme =
      process.env.NODE_ENV === "production" ? "https" : "http";
    const publicOrigin = buildOrigin(publicScheme, publicHost);
    if (publicOrigin) candidates.add(publicOrigin);
  }

  return candidates.has(origin);
}

export async function readJsonBody(
  request,
  { maxBytes = DEFAULT_MAX_BODY_BYTES } = {},
) {
  const contentType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (contentType !== "application/json") {
    return {
      ok: false,
      status: 400,
      message: INVALID_CONTENT_TYPE_MESSAGE,
    };
  }

  const contentLength = request.headers.get("content-length");
  if (contentLength !== null) {
    const length = Number(contentLength);
    if (Number.isFinite(length) && length > maxBytes) {
      return {
        ok: false,
        status: 400,
        message: OVERSIZED_BODY_MESSAGE,
      };
    }
  }

  if (!request.body) {
    return { ok: false, status: 400, message: INVALID_BODY_MESSAGE };
  }

  let text;
  try {
    const reader = request.body.getReader();
    const chunks = [];
    let total = 0;

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return {
          ok: false,
          status: 400,
          message: OVERSIZED_BODY_MESSAGE,
        };
      }
      chunks.push(value);
    }

    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, status: 400, message: INVALID_BODY_MESSAGE };
  }

  if (!text.trim()) {
    return { ok: false, status: 400, message: INVALID_BODY_MESSAGE };
  }

  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, status: 400, message: INVALID_BODY_MESSAGE };
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { ok: false, status: 400, message: INVALID_BODY_MESSAGE };
  }

  return { ok: true, data };
}

export { FORBIDDEN_ORIGIN_MESSAGE };
