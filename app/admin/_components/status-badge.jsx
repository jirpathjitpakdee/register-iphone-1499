import { isRegistrationStatus, STATUS_META } from "@/lib/status";

export function StatusBadge({ status }) {
  const meta = isRegistrationStatus(status)
    ? STATUS_META[status]
    : {
        label: status,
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
