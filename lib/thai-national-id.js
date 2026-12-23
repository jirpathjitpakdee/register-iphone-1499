const THAI_NATIONAL_ID_LENGTH = 13;
const THAI_NATIONAL_ID_CHECK_DIGIT_WEIGHTS = [13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2];


export function normalizeThaiNationalId(raw) {
  if (typeof raw !== "string") return null;
  const digits = raw.replace(/[\s-]/g, "");
  return /^\d{13}$/.test(digits) ? digits : null;
}


export function calculateThaiNationalIdCheckDigit(firstTwelveDigits) {
  if (
    typeof firstTwelveDigits !== "string" ||
    !/^\d{12}$/.test(firstTwelveDigits)
  ) {
    return null;
  }

  let sum = 0;
  for (let index = 0; index < 12; index += 1) {
    sum +=
      Number(firstTwelveDigits[index]) *
      THAI_NATIONAL_ID_CHECK_DIGIT_WEIGHTS[index];
  }

  return (11 - (sum % 11)) % 10;
}


export function validateThaiNationalId(raw) {
  if (typeof raw !== "string" || !raw.trim()) {
    return "กรุณากรอกเลขบัตรประจำตัวประชาชน";
  }

  const digits = raw.replace(/[\s-]/g, "");
  if (!/^\d{13}$/.test(digits)) {
    return `เลขบัตรประจำตัวประชาชนต้องเป็นตัวเลข ${THAI_NATIONAL_ID_LENGTH} หลัก`;
  }

  const expectedCheckDigit = calculateThaiNationalIdCheckDigit(
    digits.slice(0, 12),
  );
  if (expectedCheckDigit !== Number(digits[12])) {
    return "เลขบัตรประจำตัวประชาชนไม่ถูกต้อง กรุณาตรวจสอบเลขตรวจสอบหลักที่ 13 อีกครั้ง";
  }

  return null;
}

export function isValidThaiNationalId(raw) {
  return validateThaiNationalId(raw) === null;
}

export function formatThaiNationalId(raw) {
  const digits = typeof raw === "string" ? raw.replace(/\D/g, "") : "";
  if (digits.length !== THAI_NATIONAL_ID_LENGTH) {
    return typeof raw === "string" && raw ? raw : "-";
  }
  return `${digits.slice(0, 1)}-${digits.slice(1, 5)}-${digits.slice(5, 10)}-${digits.slice(10, 12)}-${digits.slice(12)}`;
}
