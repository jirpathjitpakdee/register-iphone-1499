"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAdminPublicHref } from "@/lib/admin-urls";
import {
  ADMIN_SESSION_COOKIE,
  authenticateStaff,
  createStaffSession,
  deleteCurrentStaffSession,
  getCurrentStaff,
  normalizeUsername,
} from "@/lib/auth";
import {
  revealStatementPasswordForStaff,
  setDocumentReviewStatusForStaff,
} from "@/lib/registration-documents";
import { PROJECT_TAG } from "@/lib/project-tag";
import { changeRegistrationStatus, StatusConflictError } from "@/lib/registrations";
import { checkRateLimit } from "@/lib/rate-limit";
import { getClientIp } from "@/lib/request";
import { getStatusLabel, isRegistrationStatus } from "@/lib/status";

const LOGIN_LIMIT = 8;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;
const MAX_NOTE_LENGTH = 300;

function asString(value) {
  return typeof value === "string" ? value : "";
}

export async function loginAction(_prevState, formData) {
  const username = asString(formData.get("username")).trim().slice(0, 80);
  const password = asString(formData.get("password"));

  if (!username || !password) {
    return { error: "กรุณากรอกชื่อผู้ใช้และรหัสผ่าน" };
  }

  const ip = await getClientIp();
  const rate = checkRateLimit(
    `admin-login:${ip}:${normalizeUsername(username)}`,
    LOGIN_LIMIT,
    LOGIN_WINDOW_MS,
  );
  if (!rate.allowed) {
    const minutes = Math.max(1, Math.ceil(rate.retryAfterSeconds / 60));
    return {
      error: `ลองเข้าสู่ระบบหลายครั้งเกินไป กรุณาลองใหม่ในอีก ${minutes} นาที`,
    };
  }

  const staff = await authenticateStaff(username, password);
  if (!staff) {
    return { error: "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง" };
  }

  let session;
  try {
    session = await createStaffSession(staff.id);
  } catch (error) {
    console.error("[admin] session create failed", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return { error: "ระบบไม่พร้อมใช้งานในขณะนี้ กรุณาลองใหม่อีกครั้ง" };
  }

  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: session.expiresAt,
  });

  redirect(await getAdminPublicHref("/admin"));
}

export async function logoutAction() {
  await deleteCurrentStaffSession();
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  redirect(await getAdminPublicHref("/admin/login"));
}

export async function updateStatusAction(_prevState, formData) {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect(await getAdminPublicHref("/admin/login"));
  }

  const registrationId = asString(formData.get("registrationId")).trim();
  const nextStatus = asString(formData.get("status")).trim();
  const note = asString(formData.get("note")).trim();

  if (!registrationId || registrationId.length > 64) {
    return { status: "error", message: "ไม่พบรายการลงทะเบียน" };
  }
  if (!isRegistrationStatus(nextStatus)) {
    return { status: "error", message: "กรุณาเลือกสถานะที่ถูกต้อง" };
  }
  if (note.length > MAX_NOTE_LENGTH) {
    return {
      status: "error",
      message: `หมายเหตุต้องไม่เกิน ${MAX_NOTE_LENGTH} ตัวอักษร`,
    };
  }

  try {
    await changeRegistrationStatus({
      registrationId,
      nextStatus,
      staff: { id: staff.id, name: staff.name },
      note: note || null,
      projectTag: PROJECT_TAG,
    });
  } catch (error) {
    if (error instanceof StatusConflictError) {
      return {
        status: "error",
        message:
          "รายการนี้ถูกแก้ไขโดยเจ้าหน้าที่ท่านอื่น กรุณารีเฟรชหน้าแล้วลองอีกครั้ง",
      };
    }
    const message = error instanceof Error ? error.message : "";
    if (message === "STATUS_UNCHANGED") {
      return {
        status: "error",
        message: `สถานะปัจจุบันเป็น “${getStatusLabel(nextStatus)}” อยู่แล้ว`,
      };
    }
    if (message === "REGISTRATION_NOT_FOUND") {
      return { status: "error", message: "ไม่พบรายการลงทะเบียน" };
    }
    const errorId = crypto.randomUUID();
    console.error("[admin] status update failed", {
      errorId,
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      status: "error",
      message: `ไม่สามารถบันทึกสถานะได้ กรุณาลองใหม่อีกครั้ง (รหัสอ้างอิงข้อผิดพลาด: ${errorId.slice(0, 8)})`,
    };
  }

  revalidatePath("/admin");
  revalidatePath(`/admin/registrations/${registrationId}`);
  return {
    status: "success",
    message: `บันทึกสถานะ “${getStatusLabel(nextStatus)}” เรียบร้อยแล้ว`,
  };
}

export async function revealStatementPasswordAction(_prevState, formData) {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect(await getAdminPublicHref("/admin/login"));
  }

  const documentId = asString(formData.get("documentId")).trim();
  const result = await revealStatementPasswordForStaff(documentId, {
    staff,
    ip: await getClientIp(),
    projectTag: PROJECT_TAG,
  });
  if (!result.ok) {
    return { status: "error", message: result.message };
  }
  if (!result.hasPassword) {
    return {
      status: "success",
      message: "เอกสารนี้ไม่ได้ระบุรหัสเปิด Statement",
      password: null,
    };
  }
  return {
    status: "success",
    message: "แสดงรหัสเปิด Statement แล้ว ระบบได้บันทึกการเข้าถึงไว้",
    password: result.password,
  };
}

export async function updateDocumentStatusAction(_prevState, formData) {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect(await getAdminPublicHref("/admin/login"));
  }

  const registrationId = asString(formData.get("registrationId")).trim();
  const documentId = asString(formData.get("documentId")).trim();
  const status = asString(formData.get("status")).trim();
  const reason = asString(formData.get("reason")).trim();

  if (registrationId.length > 64) {
    return { status: "error", message: "ไม่พบรายการลงทะเบียน" };
  }

  const result = await setDocumentReviewStatusForStaff({
    documentId,
    status,
    reason,
    staff,
    ip: await getClientIp(),
    projectTag: PROJECT_TAG,
  });
  if (!result.ok) {
    return { status: "error", message: result.message };
  }

  if (registrationId) {
    revalidatePath(`/admin/registrations/${registrationId}`);
  }
  return {
    status: "success",
    message:
      status === "REJECTED"
        ? "บันทึกว่าเอกสารถูกปฏิเสธแล้ว"
        : "คืนสถานะเอกสารเป็นพร้อมใช้งานแล้ว",
  };
}
