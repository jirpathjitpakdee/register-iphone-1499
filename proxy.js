import { NextResponse } from "next/server";
import {
  adminInternalToPublicPath,
  adminPublicToInternalPath,
  buildCanonicalAdminOrigin,
  getAdminHostRole,
  getHostHeaderValue,
  getSchemeFromHeaders,
  parseHost,
  resolveAdminHostPolicy,
} from "./lib/host-policy";

export function proxy(request) {
  const policy = resolveAdminHostPolicy();
  if (!policy.canonical) return NextResponse.next();

  const host = parseHost(getHostHeaderValue(request.headers));
  if (!host) return NextResponse.next();

  const role = getAdminHostRole(host, policy);
  const scheme = getSchemeFromHeaders(
    request.headers,
    request.nextUrl.protocol === "https:" ? "https" : "http",
  );
  const canonicalOrigin = buildCanonicalAdminOrigin({
    scheme,
    policy,
    requestHost: host,
  });
  if (!canonicalOrigin) return NextResponse.next();

  const redirectStatus = policy.isProduction ? 308 : 307;
  const { pathname, search } = request.nextUrl;

  if (role === "admin") {
    const publicPath = adminInternalToPublicPath(pathname);
    if (publicPath !== null) {
      return NextResponse.redirect(
        new URL(`${publicPath}${search}`, canonicalOrigin),
        redirectStatus,
      );
    }

    const internalPath = adminPublicToInternalPath(pathname);
    if (internalPath !== null) {
      const destination = request.nextUrl.clone();
      destination.pathname = internalPath;
      return NextResponse.rewrite(destination);
    }

    return NextResponse.next();
  }

  if (role === "alias") {
    const publicPath = adminInternalToPublicPath(pathname);
    const targetPath = publicPath ?? pathname;
    return NextResponse.redirect(
      new URL(`${targetPath}${search}`, canonicalOrigin),
      redirectStatus,
    );
  }

  const legacyPublicPath = adminInternalToPublicPath(pathname);
  if (legacyPublicPath !== null) {
    return NextResponse.redirect(
      new URL(`${legacyPublicPath}${search}`, canonicalOrigin),
      redirectStatus,
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
