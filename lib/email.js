export const MAX_EMAIL_LENGTH = 254;

export function normalizeEmail(raw) {
  if (typeof raw !== "string") return "";
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw) {
  const value = normalizeEmail(raw);
  if (!value || value.length > MAX_EMAIL_LENGTH) return false;

  const at = value.lastIndexOf("@");
  if (at <= 0 || at === value.length - 1) return false;

  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  if (local.length > 64 || domain.length > 253) return false;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) {
    return false;
  }
  if (!/^[a-z0-9.!$%&'*+/=?^_`{|}~-]+$/.test(local)) return false;
  if (
    !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(
      domain,
    )
  ) {
    return false;
  }

  const tld = domain.slice(domain.lastIndexOf(".") + 1);
  return tld.length >= 2;
}
