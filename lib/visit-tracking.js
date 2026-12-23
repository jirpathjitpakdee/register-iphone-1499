export const REGISTER_PATH = "/register";
export const VISITOR_COOKIE_NAME = "nextett_visitor";
export const VISITOR_COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
export const VISIT_RETENTION_DAYS = 90;

export const VISIT_ENTRY_POINTS = Object.freeze({
  direct: "เข้าหน้าโดยตรง",
  other: "ลิงก์อื่น / ไม่ทราบแหล่งที่มา",
  home_start: "หน้าแรก · เริ่มลงทะเบียน",
  home_launch: "หน้าแรก · ลงทะเบียนรับสิทธิ์",
  home_choose_model: "หน้าแรก · เลือกรุ่นและลงทะเบียน",
  home_offer_poster: "หน้าแรก · โปสเตอร์ข้อเสนอหลัก",
  home_wide_band: "หน้าแรก · แบนเนอร์กลางหน้า",
  header_register: "แถบนำทาง · ลงทะเบียนรับโปร",
  header_choose_device: "แถบนำทาง · เลือกรุ่น",
  mobile_sticky: "แถบลอยมือถือ · ลงทะเบียน",
});

export const VISIT_RANGES = Object.freeze({
  today: { label: "วันนี้", days: 1 },
  "7d": { label: "7 วันล่าสุด", days: 7 },
  "30d": { label: "30 วันล่าสุด", days: 30 },
});

export const DEFAULT_VISIT_RANGE = "7d";

export function isKnownVisitEntryPoint(value) {
  return typeof value === "string" && Object.hasOwn(VISIT_ENTRY_POINTS, value);
}

export function resolveVisitEntryPoint(raw, { attributed = false } = {}) {
  if (typeof raw === "string" && raw.trim()) {
    const normalized = raw.trim();
    return isKnownVisitEntryPoint(normalized) ? normalized : "other";
  }
  return attributed ? "other" : "direct";
}

export function getVisitEntryPointLabel(entryPoint) {
  return VISIT_ENTRY_POINTS[entryPoint] ?? entryPoint ?? "ไม่ระบุ";
}

export function buildRegisterEntryHref(entryPoint, hash = "") {
  const params = new URLSearchParams();
  if (isKnownVisitEntryPoint(entryPoint)) {
    params.set("entry", entryPoint);
  }
  const query = params.toString();
  const safeHash =
    typeof hash === "string" && hash.startsWith("#")
      ? hash
      : hash
        ? `#${hash}`
        : "";
  return `${REGISTER_PATH}${query ? `?${query}` : ""}${safeHash}`;
}

export function resolveVisitRange(raw) {
  return typeof raw === "string" && Object.hasOwn(VISIT_RANGES, raw)
    ? raw
    : DEFAULT_VISIT_RANGE;
}
