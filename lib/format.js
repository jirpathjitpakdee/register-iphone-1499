export function formatThaiBaht(amount) {
  return new Intl.NumberFormat("th-TH").format(amount);
}

const thaiDateTimeFormatter = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

const thaiDateFormatter = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeZone: "Asia/Bangkok",
});

export function formatThaiDateTime(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return thaiDateTimeFormatter.format(date);
}

export function formatThaiDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return thaiDateFormatter.format(date);
}

export function formatPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return phone;
}

export function maskPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length !== 10) {
    return digits.length > 4
      ? `${digits.slice(0, 2)}***${digits.slice(-2)}`
      : "***";
  }
  return `${digits.slice(0, 3)}-XXX-XX${digits.slice(-2)}`;
}
