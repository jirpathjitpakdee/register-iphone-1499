const ADMIN_INTERNAL_PREFIX = "/admin";

function normalizePathname(pathname) {
  if (!pathname) return "/";
  let path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (path.length > 1) {
    path = path.replace(/\/+$/, "");
    if (!path) path = "/";
  }
  return path;
}

function formatHost(hostname, port) {
  return port ? `${hostname}:${port}` : hostname;
}


export function parseHost(value) {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  if (/[\s/\\@?#*]/.test(raw)) return null;

  let hostname = "";
  let port = "";

  if (raw.startsWith("[")) {
    const closing = raw.indexOf("]");
    if (closing === -1) return null;
    hostname = raw.slice(0, closing + 1).toLowerCase();
    const rest = raw.slice(closing + 1);
    if (rest) {
      if (!rest.startsWith(":")) return null;
      port = rest.slice(1);
    }
  } else {
    const firstColon = raw.indexOf(":");
    if (firstColon !== -1) {
      if (raw.indexOf(":", firstColon + 1) !== -1) return null;
      hostname = raw.slice(0, firstColon).toLowerCase();
      port = raw.slice(firstColon + 1);
    } else {
      hostname = raw.toLowerCase();
    }
  }

  if (!hostname.startsWith("[")) {
    hostname = hostname.replace(/\.$/, "");
    if (!hostname || hostname.startsWith(".") || hostname.includes("..")) {
      return null;
    }
    if (!/^[a-z0-9.-]+$/.test(hostname)) return null;
  }

  if (port) {
    if (!/^\d{1,5}$/.test(port)) return null;
    const portNumber = Number(port);
    if (portNumber < 1 || portNumber > 65535) return null;
    port = String(portNumber);
  }

  return { hostname, port };
}


export function parseConfiguredHost(value) {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) {
    try {
      const url = new URL(raw);
      if (url.pathname !== "/" && url.pathname !== "") return null;
      if (url.search || url.hash || url.username || url.password) return null;
      return parseHost(url.host);
    } catch {
      return null;
    }
  }
  return parseHost(raw);
}


export function resolvePublicSiteHost(env = process.env) {
  for (const key of [
    "PUBLIC_CANONICAL_HOST",
    "PUBLIC_SITE_URL",
    "SITE_URL",
    "NEXT_PUBLIC_SITE_URL",
    "APP_URL",
  ]) {
    const host = parseConfiguredHost(env?.[key] ?? "");
    if (host) return host;
  }

  const adminHost = parseConfiguredHost(env?.ADMIN_CANONICAL_HOST ?? "");
  if (adminHost?.hostname.startsWith("admin.")) {
    const hostname = adminHost.hostname.slice("admin.".length);
    if (hostname) {
      return { hostname, port: adminHost.port };
    }
  }
  return null;
}

export function getHostHeaderValue(headersLike) {
  const forwardedHost = headersLike?.get?.("x-forwarded-host");
  if (typeof forwardedHost === "string" && forwardedHost.trim()) {
    const first = forwardedHost.split(",")[0]?.trim();
    if (first) return first;
  }
  const host = headersLike?.get?.("host");
  return typeof host === "string" ? host.trim() : "";
}

export function getSchemeFromHeaders(headersLike, fallback = "http") {
  const forwardedProto = headersLike?.get?.("x-forwarded-proto");
  if (typeof forwardedProto === "string" && forwardedProto.trim()) {
    const first = forwardedProto.split(",")[0]?.trim().toLowerCase();
    if (first === "https" || first === "http") return first;
  }
  return fallback === "https" ? "https" : "http";
}

function firstCommaValue(value) {
  if (typeof value !== "string") return "";
  return value.split(",")[0]?.trim() ?? "";
}

function isPrivateOrLocalHostname(hostname) {
  if (!hostname) return true;
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return true;
  if (hostname === "[::1]" || hostname === "0.0.0.0" || hostname === "::1") {
    return true;
  }
  const ipv4 = hostname.match(
    /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/,
  );
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    return (
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  }
  if (hostname.startsWith("[")) return false;
  // Single-label names are internal service names, not public hosts.
  return !hostname.includes(".");
}

export function getRequestPublicOrigin(headersLike, env = process.env) {
  const isProduction = env.NODE_ENV === "production";
  const candidates = [
    parseHost(headersLike?.get?.("host") ?? ""),
    parseHost(firstCommaValue(headersLike?.get?.("x-forwarded-host"))),
  ].filter(Boolean);

  for (const host of candidates) {
    if (isProduction && isPrivateOrLocalHostname(host.hostname)) continue;
    const scheme = isProduction
      ? "https"
      : getSchemeFromHeaders(headersLike, "http");
    return `${scheme}://${formatHost(host.hostname, host.port)}`;
  }
  return null;
}

export function resolveAdminHostPolicy(env = process.env) {
  const isProduction = env.NODE_ENV === "production";
  const configuredCanonical = parseConfiguredHost(
    env.ADMIN_CANONICAL_HOST ?? "",
  );
  const canonical =
    configuredCanonical ??
    (isProduction ? null : { hostname: "admin.localhost", port: "" });

  const aliases = String(env.ADMIN_ALIAS_HOSTS ?? "")
    .split(",")
    .map((entry) => parseConfiguredHost(entry))
    .filter(Boolean);

  return {
    isProduction,
    canonical,
    canonicalConfigured: Boolean(configuredCanonical),
    aliases,
    publicSiteHost: resolvePublicSiteHost(env),
  };
}

export function hostMatchesRule(host, rule) {
  if (!host || !rule) return false;
  if (host.hostname !== rule.hostname) return false;
  if (rule.port) return host.port === rule.port;
  return true;
}

export function getAdminHostRole(host, policy) {
  if (!host || !policy?.canonical) return "public";
  if (hostMatchesRule(host, policy.canonical)) return "admin";
  if (policy.aliases?.some((alias) => hostMatchesRule(host, alias))) {
    return "alias";
  }
  return "public";
}

export function buildCanonicalAdminOrigin({ scheme, policy, requestHost }) {
  if (!policy?.canonical) return null;
  let port = policy.canonical.port;
  if (!port && !policy.isProduction && requestHost?.port) {
    port = requestHost.port;
  }
  return `${scheme}://${formatHost(policy.canonical.hostname, port)}`;
}

export function buildPublicSiteOrigin({ scheme, policy, requestHost }) {
  if (!policy) return null;
  if (policy.publicSiteHost) {
    return `${scheme}://${formatHost(
      policy.publicSiteHost.hostname,
      policy.publicSiteHost.port,
    )}`;
  }
  const canonical = policy.canonical;
  if (!canonical) return null;
  if (!canonical.hostname.startsWith("admin.")) return null;

  const publicHostname = canonical.hostname.slice("admin.".length);
  if (!publicHostname) return null;

  let port = canonical.port;
  if (!port && !policy.isProduction && requestHost?.port) {
    port = requestHost.port;
  }
  return `${scheme}://${formatHost(publicHostname, port)}`;
}

export function adminInternalToPublicPath(pathname) {
  const path = normalizePathname(pathname);
  if (path === ADMIN_INTERNAL_PREFIX) return "/";
  if (path === `${ADMIN_INTERNAL_PREFIX}/login`) return "/login";
  if (path === `${ADMIN_INTERNAL_PREFIX}/visits`) return "/visits";
  if (path.startsWith(`${ADMIN_INTERNAL_PREFIX}/registrations/`)) {
    const rest = path.slice(`${ADMIN_INTERNAL_PREFIX}/registrations/`.length);
    if (rest) return `/registrations/${rest}`;
  }
  return null;
}

export function adminPublicToInternalPath(pathname) {
  const path = normalizePathname(pathname);
  if (path === "/") return ADMIN_INTERNAL_PREFIX;
  if (path === "/login") return `${ADMIN_INTERNAL_PREFIX}/login`;
  if (path === "/visits") return `${ADMIN_INTERNAL_PREFIX}/visits`;
  if (path.startsWith("/registrations/")) {
    const rest = path.slice("/registrations/".length);
    if (rest) return `${ADMIN_INTERNAL_PREFIX}/registrations/${rest}`;
  }
  return null;
}
