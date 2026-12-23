import {
  EMAIL_CONFIRMATION_STATUS_META,
  isEmailConfirmationStatus,
} from "@/lib/email-status";

export function EmailStatusBadge({ status }) {
  const meta = isEmailConfirmationStatus(status)
    ? EMAIL_CONFIRMATION_STATUS_META[status]
    : {
        label: status ? String(status) : "ไม่มีสถานะอีเมล",
        className: "bg-slate-100 text-slate-700 ring-slate-500/20",
      };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${meta.className}`}
    >
      {meta.label}
    </span>
  );
}
