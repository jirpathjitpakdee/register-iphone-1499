import { z } from "zod";
import { BRANCH_OPTIONS, CAMPAIGN, INSTALLMENT_OPTIONS } from "./catalog.js";
import { isValidEmail, MAX_EMAIL_LENGTH, normalizeEmail } from "./email.js";
import {
  isValidThaiNationalId,
  normalizeThaiNationalId,
} from "./thai-national-id.js";


export function normalizeThaiPhone(raw) {
  if (typeof raw !== "string") return null;
  let value = raw.trim().replace(/[\s\-().]/g, "");
  if (value.startsWith("+66")) {
    value = `0${value.slice(3)}`;
  } else if (value.startsWith("66") && value.length === 11) {
    value = `0${value.slice(2)}`;
  }
  if (!/^\d{10}$/.test(value)) return null;
  if (!/^0[689]\d{8}$/.test(value)) return null;
  return value;
}

export function normalizeFullName(raw) {
  return raw.trim().replace(/\s+/g, " ");
}

const fullNameSchema = z
  .string({ error: "กรุณากรอกชื่อ-นามสกุล" })
  .max(100, "ชื่อ-นามสกุลต้องไม่เกิน 100 ตัวอักษร")
  .transform(normalizeFullName)
  .refine((value) => value.length >= 2, "กรุณากรอกชื่อ-นามสกุล")
  .refine(
    (value) => /^[\p{L}\p{M}][\p{L}\p{M}.\-'\s]*$/u.test(value),
    "ชื่อ-นามสกุลใช้ได้เฉพาะตัวอักษร ช่องว่าง จุด ขีดกลาง หรือเครื่องหมายอะพอสทรอฟีเท่านั้น",
  );

const phoneSchema = z
  .string({ error: "กรุณากรอกเบอร์โทรศัพท์" })
  .transform(normalizeThaiPhone)
  .refine(
    (value) => value !== null,
    "กรุณากรอกเบอร์มือถือไทย 10 หลัก เช่น 0812345678",
  );

const emailSchema = z
  .string({ error: "กรุณากรอกอีเมล" })
  .transform(normalizeEmail)
  .refine((value) => value.length > 0, "กรุณากรอกอีเมล")
  .refine(
    (value) => value.length <= MAX_EMAIL_LENGTH,
    `อีเมลต้องไม่เกิน ${MAX_EMAIL_LENGTH} ตัวอักษร`,
  )
  .refine(
    (value) => isValidEmail(value),
    "กรุณากรอกอีเมลให้ถูกต้อง เช่น name@example.com",
  );

const nationalIdSchema = z
  .string({ error: "กรุณากรอกเลขบัตรประจำตัวประชาชน" })
  .transform((value) => normalizeThaiNationalId(value))
  .refine(
    (value) => value !== null,
    "กรุณากรอกเลขบัตรประจำตัวประชาชน 13 หลัก",
  )
  .refine(
    (value) => value === null || isValidThaiNationalId(value),
    "เลขบัตรประจำตัวประชาชนไม่ถูกต้อง กรุณาตรวจสอบเลขตรวจสอบหลักที่ 13 อีกครั้ง",
  );

const branchSchema = z
  .string({ error: "กรุณาเลือกพื้นที่ที่สะดวกจากตัวเลือก" })
  .optional()
  .transform((value) => (value && value.trim() ? value.trim() : undefined))
  .refine(
    (value) =>
      value === undefined || BRANCH_OPTIONS.includes(value),
    "กรุณาเลือกพื้นที่ที่สะดวกจากตัวเลือก",
  );

export const registrationSchema = z.object({
  fullName: fullNameSchema,
  nationalId: nationalIdSchema,
  phone: phoneSchema,
  email: emailSchema,
  brand: z
    .string({ error: "กรุณาเลือกความจุ" })
    .min(1, "กรุณาเลือกความจุ"),
  modelId: z
    .string({ error: "กรุณาเลือกรุ่น" })
    .min(1, "กรุณาเลือกรุ่น"),
  packageCode: z
    .string({ error: "กรุณาเลือกแพ็กเกจ" })
    .min(1, "กรุณาเลือกแพ็กเกจ"),
  installmentMonths: z
    .number({ error: "กรุณาเลือกระยะเวลาผ่อน" })
    .int("ระยะเวลาผ่อนไม่ถูกต้อง")
    .positive("ระยะเวลาผ่อนไม่ถูกต้อง")
    .refine(
      (value) => INSTALLMENT_OPTIONS.includes(value),
      "ระยะเวลาผ่อนนี้ไม่เปิดให้เลือกสำหรับข้อเสนอนี้",
    ),
  branch: branchSchema,
  privacyConsent: z
    .boolean({ error: "กรุณาอ่านและยอมรับประกาศความเป็นส่วนตัวและเงื่อนไขแคมเปญก่อนส่งข้อมูล" })
    .refine((value) => value === true, {
      error: "กรุณาอ่านและยอมรับประกาศความเป็นส่วนตัวและเงื่อนไขแคมเปญก่อนส่งข้อมูล",
    }),
  marketingConsent: z
    .boolean({ error: "ค่าความยินยอมทางการตลาดไม่ถูกต้อง" })
    .optional()
    .default(false),
});

export function sanitizeTrackingValue(raw, fallback) {
  if (typeof raw !== "string") return fallback;
  const cleaned = raw
    .trim()
    .replace(/[^\p{L}\p{N}\s._\-/:]/gu, "")
    .slice(0, 64)
    .trim();
  return cleaned || fallback;
}

export const PRIVACY_VERSION = CAMPAIGN.privacyVersion;
