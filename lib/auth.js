import { createHash, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminPublicHref } from "./admin-urls";
import { getDb } from "./db";

export const ADMIN_SESSION_COOKIE = "nextett_admin_session";
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SCRYPT_KEY_LENGTH = 64;

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(
    password.normalize("NFKC"),
    salt,
    SCRYPT_KEY_LENGTH,
  ).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password, storedHash) {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, hashHex] = parts;
  if (!salt || !hashHex) return false;
  let expected;
  try {
    expected = Buffer.from(hashHex, "hex");
  } catch {
    return false;
  }
  if (expected.length === 0) return false;
  const actual = scryptSync(password.normalize("NFKC"), salt, expected.length);
  return (
    actual.length === expected.length && timingSafeEqual(actual, expected)
  );
}

const DUMMY_PASSWORD_HASH = hashPassword("not-a-real-user-password");

export function normalizeUsername(username) {
  return username.trim().toLowerCase();
}

function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function authenticateStaff(usernameRaw, password) {
  const username = normalizeUsername(usernameRaw);
  if (!username || !password) return null;

  let user = null;

  try {
    user = await getDb().staffUser.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        active: true,
        passwordHash: true,
      },
    });
  } catch {
    return null;
  }

  const storedHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
  const passwordOk = verifyPassword(password, storedHash);
  if (!user || !user.active || !passwordOk) return null;

  return {
    id: user.id,
    username: user.username,
    name: user.name,
    role: user.role,
  };
}

export async function createStaffSession(userId) {
  const db = getDb();
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.$transaction(async (tx) => {
    await tx.staffSession.deleteMany({
      where: { expiresAt: { lte: new Date() } },
    });
    await tx.staffSession.create({
      data: { tokenHash, userId, expiresAt },
    });
  });

  return { token, expiresAt };
}

export async function deleteCurrentStaffSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return;
  try {
    await getDb().staffSession.deleteMany({
      where: { tokenHash: hashSessionToken(token) },
    });
  } catch {
    // Ignore cleanup failures during logout; the cookie is still cleared.
  }
}

export const getCurrentStaff = cache(async () => {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const session = await getDb().staffSession.findUnique({
      where: { tokenHash: hashSessionToken(token) },
      select: {
        expiresAt: true,
        user: {
          select: {
            id: true,
            username: true,
            name: true,
            role: true,
            active: true,
          },
        },
      },
    });

    if (!session || session.expiresAt <= new Date() || !session.user.active) {
      return null;
    }

    return {
      id: session.user.id,
      username: session.user.username,
      name: session.user.name,
      role: session.user.role,
    };
  } catch {
    return null;
  }
});

export async function requireStaff() {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect(await getAdminPublicHref("/admin/login"));
  }
  return staff;
}
