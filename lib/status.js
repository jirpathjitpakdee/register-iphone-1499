export const REGISTRATION_STATUSES = [
  "NEW",
  "CONTACTED",
  "CONFIRMED",
  "CANCELLED",
];

export const STATUS_META = {
  NEW: {
    label: "ใหม่",
    description: "ลงทะเบียนแล้ว รอเจ้าหน้าที่ติดต่อกลับ",
    className: "bg-sky-50 text-sky-800 ring-sky-600/20",
  },
  CONTACTED: {
    label: "ติดต่อแล้ว",
    description: "เจ้าหน้าที่ติดต่อลูกค้าแล้ว",
    className: "bg-amber-50 text-amber-800 ring-amber-600/20",
  },
  CONFIRMED: {
    label: "ยืนยันแล้ว",
    description: "ลูกค้ายืนยันข้อเสนอและดำเนินการต่อ",
    className: "bg-emerald-50 text-emerald-800 ring-emerald-600/20",
  },
  CANCELLED: {
    label: "ยกเลิก",
    description: "รายการถูกยกเลิกหรือลูกค้าไม่ประสงค์ดำเนินการต่อ",
    className: "bg-rose-50 text-rose-800 ring-rose-600/20",
  },
};

export function isRegistrationStatus(value) {
  return (
    typeof value === "string" &&
    REGISTRATION_STATUSES.includes(value)
  );
}

export function getStatusLabel(status) {
  return isRegistrationStatus(status) ? STATUS_META[status].label : status;
}
