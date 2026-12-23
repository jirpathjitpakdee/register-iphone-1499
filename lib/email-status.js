export const EMAIL_CONFIRMATION_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "EXPIRED",
];

export const EMAIL_CONFIRMATION_STATUS_META = {
  PENDING: {
    label: "รอยืนยันอีเมล",
    description: "สร้างรายการแล้ว แต่ยังไม่มีการยืนยันอีเมลที่ตรวจสอบได้",
    className: "bg-sky-50 text-sky-800 ring-sky-600/20",
  },
  CONFIRMED: {
    label: "ยืนยันอีเมลแล้ว",
    description: "ผู้ใช้กดลิงก์ยืนยันอีเมลสำเร็จแล้ว",
    className: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  },
  EXPIRED: {
    label: "ลิงก์ยืนยันหมดอายุ",
    description: "ลิงก์ยืนยันอีเมลหมดอายุก่อนมีการยืนยัน",
    className: "bg-amber-50 text-amber-800 ring-amber-600/20",
  },
};

export const EMAIL_SEND_STATUS_META = {
  PENDING: {
    label: "รอดำเนินการส่ง",
    className: "bg-slate-100 text-slate-700 ring-slate-500/20",
  },
  SENT: {
    label: "ส่งคำขอไปยังผู้ให้บริการอีเมลแล้ว",
    className: "bg-sky-50 text-sky-800 ring-sky-600/20",
  },
  FAILED: {
    label: "ส่งคำขอไม่สำเร็จ",
    className: "bg-rose-50 text-rose-800 ring-rose-600/20",
  },
};

export function isEmailConfirmationStatus(value) {
  return (
    typeof value === "string" &&
    EMAIL_CONFIRMATION_STATUSES.includes(value)
  );
}

export function getEmailConfirmationStatusLabel(status) {
  return isEmailConfirmationStatus(status)
    ? EMAIL_CONFIRMATION_STATUS_META[status].label
    : status ?? "ไม่ระบุ";
}
