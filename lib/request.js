import { headers } from "next/headers";

function trustProxyHeaders() {
  const raw = process.env.TRUST_PROXY_HEADERS;
  if (raw === undefined) return true;
  return !/^(0|false|no|off)$/i.test(raw.trim());
}


export function getClientIpFromHeaders(headerStore) {
  if (!headerStore?.get || !trustProxyHeaders()) return "unknown";

  const forwarded = headerStore.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headerStore.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export async function getClientIp() {
  const headerStore = await headers();
  return getClientIpFromHeaders(headerStore);
}
