"use client";

import { useActionState } from "react";
import { updateDocumentStatusAction } from "@/app/actions/admin";
import { initialDocumentActionState } from "@/lib/admin-action-state";

export function DocumentReviewForm({
  registrationId,
  documentId,
  status,
}) {
  const [state, formAction, pending] = useActionState(
    updateDocumentStatusAction,
    initialDocumentActionState,
  );
  const rejecting = status !== "REJECTED";

  return (
    <form action={formAction} className="mt-2 space-y-2">
      <input type="hidden" name="registrationId" value={registrationId} />
      <input type="hidden" name="documentId" value={documentId} />
      <input
        type="hidden"
        name="status"
        value={rejecting ? "REJECTED" : "UPLOADED"}
      />

      {rejecting ? (
        <div>
          <label
            htmlFor={`document-reason-${documentId}`}
            className="block text-xs font-medium text-slate-600"
          >
            หมายเหตุการปฏิเสธ (ไม่บังคับ · ไม่เกิน 300 ตัวอักษร)
          </label>
          <textarea
            id={`document-reason-${documentId}`}
            name="reason"
            rows={2}
            maxLength={300}
            placeholder="เช่น ไฟล์ไม่ชัดเจนหรือเป็นเอกสารผิดประเภท"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs leading-5 text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </div>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className={
          rejecting
            ? "rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
            : "rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        {pending
          ? "กำลังบันทึก..."
          : rejecting
            ? "ทำเครื่องหมายว่าถูกปฏิเสธ"
            : "คืนสถานะเป็นพร้อมใช้งาน"}
      </button>

      {state.status === "error" ? (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-900"
        >
          {state.message}
        </p>
      ) : state.status === "success" ? (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2 text-xs text-emerald-900"
        >
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
