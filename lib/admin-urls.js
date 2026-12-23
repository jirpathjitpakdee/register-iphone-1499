import { headers } from "next/headers";
import {
  adminInternalToPublicPath,
  buildPublicSiteOrigin,
  getAdminHostRole,
  getHostHeaderValue,
  getSchemeFromHeaders,
  parseHost,
  resolveAdminHostPolicy,
} from "./host-policy";

async function getRequestContext() {
  const headerStore = await headers();
  const policy = resolveAdminHostPolicy();
  const host = parseHost(getHostHeaderValue(headerStore));
  const fallbackScheme =
    process.env.NODE_ENV === "production" ? "https" : "http";
  const scheme = getSchemeFromHeaders(headerStore, fallbackScheme);
  const role = getAdminHostRole(host, policy);
  return { policy, host, scheme, role };
}

function toAdminPublicPath(internalPath, role) {
  if (role !== "admin" && role !== "alias") return internalPath;
  return adminInternalToPublicPath(internalPath) ?? internalPath;
}

function toPublicSiteHref(pathname, { policy, host, scheme, role }) {
  if (role !== "admin" && role !== "alias") return pathname;
  const origin = buildPublicSiteOrigin({ scheme, policy, requestHost: host });
  if (!origin) return pathname;
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${origin}${normalized}`;
}


export async function getAdminPublicHref(internalPath) {
  const { role } = await getRequestContext();
  return toAdminPublicPath(internalPath, role);
}


export async function getPublicSiteHref(pathname) {
  const context = await getRequestContext();
  return toPublicSiteHref(pathname, context);
}

export async function getAdminUrlBuilders() {
  const context = await getRequestContext();
  return {
    adminHref(internalPath) {
      return toAdminPublicPath(internalPath, context.role);
    },
    publicSiteHref(pathname) {
      return toPublicSiteHref(pathname, context);
    },
  };
}
