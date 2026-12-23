import { randomUUID } from "node:crypto";
import { isIP } from "node:net";
import { requireStaff } from "./auth";
import { getDb } from "./db";
import { checkRateLimit } from "./rate-limit";
import { requireProjectTag, resolveProjectTag } from "./project-tag";
import { sanitizeTrackingValue } from "./validation";
import {
  resolveVisitRange,
  VISIT_RANGES,
  VISIT_RETENTION_DAYS,
  isKnownVisitEntryPoint,
} from "./visit-tracking";

const VISIT_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;
const VISITOR_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
const VISIT_RATE_LIMIT = 120;
const VISIT_RATE_WINDOW_MS = 10 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const BANGKOK_OFFSET_MS = 7 * 60 * 60 * 1000;

const INVALID_VISIT_MESSAGE = "ข้อมูลการเข้าชมไม่ถูกต้อง";
const RATE_LIMIT_MESSAGE =
  "มีการบันทึกสถิติบ่อยเกินไป กรุณาลองใหม่อีกครั้งภายหลัง";

const globalForVisitCleanup = globalThis;

export function isValidVisitorId(value) {
  return typeof value === "string" && VISITOR_ID_PATTERN.test(value);
}

export function createVisitorId() {
  return randomUUID();
}

function normalizeIpAddress(value) {
  if (typeof value !== "string") return null;
  let candidate = value.trim();
  if (!candidate || candidate === "unknown") return null;

  if (candidate.startsWith("[") && candidate.includes("]")) {
    candidate = candidate.slice(1, candidate.indexOf("]"));
  } else if (/^\d{1,3}(?:\.\d{1,3}){3}:\d+$/.test(candidate)) {
    candidate = candidate.slice(0, candidate.lastIndexOf(":"));
  }

  const version = isIP(candidate);
  if (version === 0) return null;
  return version === 6 ? candidate.toLowerCase() : candidate;
}

function isVisitObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isUniqueConstraintError(error) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

function errorCode(error) {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = error.code;
    if (typeof code === "string") return code;
  }
  return undefined;
}

async function pruneExpiredVisits(db, nowMs, projectTag) {
  const cleanupKey = `registerVisitLastCleanupAt:${projectTag}`;
  const lastCleanupAt = globalForVisitCleanup[cleanupKey] ?? 0;
  if (nowMs - lastCleanupAt < CLEANUP_INTERVAL_MS) return;
  globalForVisitCleanup[cleanupKey] = nowMs;

  try {
    await db.registerVisit.deleteMany({
      where: {
        projectTag,
        visitedAt: {
          lt: new Date(nowMs - VISIT_RETENTION_DAYS * DAY_MS),
        },
      },
    });
  } catch {
    // Cleanup is best-effort and must not block recording a visit.
  }
}

export async function recordRegisterVisit(input, options = {}) {
  const projectTag = resolveProjectTag(options.projectTag);
  const raw = isVisitObject(input) ? input : {};

  if (
    typeof raw.visitId !== "string" ||
    !VISIT_ID_PATTERN.test(raw.visitId.trim())
  ) {
    return { ok: false, status: 422, message: INVALID_VISIT_MESSAGE };
  }

  if (
    typeof raw.entryPoint !== "string" ||
    !isKnownVisitEntryPoint(raw.entryPoint)
  ) {
    return { ok: false, status: 422, message: INVALID_VISIT_MESSAGE };
  }

  const ip =
    typeof options.ip === "string" && options.ip.trim()
      ? options.ip.trim().slice(0, 128)
      : "unknown";
  const rate = checkRateLimit(
    `register-visit:${projectTag}:${ip}`,
    VISIT_RATE_LIMIT,
    VISIT_RATE_WINDOW_MS,
  );
  if (!rate.allowed) {
    return {
      ok: false,
      status: 429,
      message: RATE_LIMIT_MESSAGE,
      retryAfterSeconds: rate.retryAfterSeconds,
    };
  }

  const existingVisitorId = isValidVisitorId(options.visitorId)
    ? options.visitorId
    : null;
  const visitorId = existingVisitorId ?? createVisitorId();
  const isNewVisitor = existingVisitorId === null;
  const ipAddress = normalizeIpAddress(ip);

  const visitId = raw.visitId.trim();
  const entryPoint = raw.entryPoint;
  const source = sanitizeTrackingValue(raw.source, null);
  const campaignCode = sanitizeTrackingValue(raw.campaignCode, null);
  const now = new Date();

  try {
    const db = getDb();
    await pruneExpiredVisits(db, now.getTime(), projectTag);
    await db.registerVisit.create({
      data: {
        projectTag,
        visitId,
        visitorId,
        ipAddress,
        entryPoint,
        source,
        campaignCode,
        visitedAt: now,
      },
    });
    return {
      ok: true,
      status: 201,
      duplicate: false,
      visitorId,
      isNewVisitor,
    };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        ok: true,
        status: 200,
        duplicate: true,
        visitorId,
        isNewVisitor,
      };
    }

    const errorId = randomUUID();
    console.error("[register-visits] save failed", {
      errorId,
      code: errorCode(error),
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      ok: false,
      status: 500,
      message: `ไม่สามารถบันทึกสถิติการเข้าชมได้ในขณะนี้ (รหัสอ้างอิงข้อผิดพลาด: ${errorId.slice(0, 8)})`,
      errorId,
    };
  }
}

function startOfBangkokDayDaysAgo(now, daysBack) {
  const shifted = new Date(now.getTime() + BANGKOK_OFFSET_MS);
  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth();
  const day = shifted.getUTCDate();
  return new Date(Date.UTC(year, month, day - daysBack) - BANGKOK_OFFSET_MS);
}

export async function getRegisterVisitStats(rawRange, projectTagInput) {
  const projectTag = requireProjectTag(projectTagInput);
  await requireStaff();

  const range = resolveVisitRange(
    Array.isArray(rawRange) ? rawRange[0] : rawRange,
  );
  const { days, label: rangeLabel } = VISIT_RANGES[range];
  const now = new Date();
  const from = startOfBangkokDayDaysAgo(now, days - 1);
  const where = { projectTag, visitedAt: { gte: from } };
  const db = getDb();
  await pruneExpiredVisits(db, now.getTime(), projectTag);

  const [pageViews, groupedEntries, uniquePairs] = await Promise.all([
    db.registerVisit.count({ where }),
    db.registerVisit.groupBy({
      by: ["entryPoint"],
      where,
      _count: { _all: true },
    }),
    db.registerVisit.findMany({
      where,
      distinct: ["entryPoint", "visitorId"],
      select: { entryPoint: true, visitorId: true },
    }),
  ]);

  const allVisitors = new Set();
  const uniqueByEntry = new Map();
  for (const row of uniquePairs) {
    allVisitors.add(row.visitorId);
    if (!uniqueByEntry.has(row.entryPoint)) {
      uniqueByEntry.set(row.entryPoint, new Set());
    }
    uniqueByEntry.get(row.entryPoint).add(row.visitorId);
  }

  const breakdown = groupedEntries
    .map((row) => ({
      entryPoint: row.entryPoint,
      pageViews: row._count._all,
      uniqueVisitors: uniqueByEntry.get(row.entryPoint)?.size ?? 0,
    }))
    .sort(
      (a, b) =>
        b.pageViews - a.pageViews || a.entryPoint.localeCompare(b.entryPoint),
    );

  return {
    range,
    rangeLabel,
    from,
    to: now,
    pageViews,
    uniqueVisitors: allVisitors.size,
    breakdown,
    retentionDays: VISIT_RETENTION_DAYS,
  };
}
