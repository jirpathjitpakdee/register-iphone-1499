"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { updateStatusAction } from "@/app/actions/admin";
import { initialStatusState } from "@/lib/admin-action-state";
import {
  getStatusLabel,
  REGISTRATION_STATUSES,
  STATUS_META,
} from "@/lib/status";

export function StatusUpdateForm({ registrationId, currentStatus }) {
  const [state, formAction, pending] = useActionState(
    updateStatusAction,
    initialStatusState,
  );
  const [note, setNote] = useState("");
  const messageRef = useRef(null);

  useEffect(() => {
    if (state.status !== "idle") messageRef.current?.focus();
  }, [state]);

  return (
    <form
      action={formAction}
      className="rounded-3xl border border-[#c6d9ec] bg-white p-5 shadow-sm"
    >
      <h2 className="text-base font-bold text-slate-950">
        เปลี่ยนสถานะรายการ
      </h2>
      <p className="mt-1 text-xs leading-6 text-slate-600">
        สถานะปัจจุบัน:{" "}
        <span className="font-semibold text-slate-800">
          {getStatusLabel(currentStatus)}
        </span>{" "}
        ทุกการเปลี่ยนแปลงจะบันทึกชื่อเจ้าหน้าที่และเวลาโดยอัตโนมัติ
      </p>

      <input type="hidden" name="registrationId" value={registrationId} />

      <div
        ref={messageRef}
        tabIndex={-1}
        aria-live="polite"
        role={state.status === "error" ? "alert" : "status"}
        className={
          state.status === "success"
            ? "mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            : state.status === "error"
              ? "mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              : "sr-only"
        }
      >
        {state.message ?? ""}
      </div>

      <div className="mt-4">
        <label
          htmlFor="status-next"
          className="block text-xs font-semibold text-slate-700"
        >
          สถานะใหม่
        </label>
        <select
          key={currentStatus}
          id="status-next"
          name="status"
          defaultValue={currentStatus}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm focus:border-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
        >
          {REGISTRATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_META[status].label} — {status}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        <label
          htmlFor="status-note"
          className="block text-xs font-semibold text-slate-700"
        >
          หมายเหตุ{" "}
          <span className="font-normal text-slate-600">
            (ไม่บังคับ · ไม่เกิน 300 ตัวอักษร)
          </span>
        </label>
        <textarea
          id="status-note"
          name="note"
          rows={3}
          maxLength={300}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="เช่น ลูกค้านัดหมายติดต่อกลับช่วงเย็น"
          aria-describedby="status-note-hint"
          className="mt-1.5 w-full resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
        />
        <p id="status-note-hint" className="mt-1.5 text-xs leading-5 text-slate-600">
          ห้ามบันทึกข้อมูลอ่อนไหว เช่น เลขบัตรประชาชน เลขบัญชีธนาคาร
          หรือรายละเอียดทางการเงินในช่องนี้ ({note.length}/300)
        </p>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2e52] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#17406e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2e52] disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {pending ? (
          <>
            <span
              className="spinner h-4 w-4 rounded-full border-2 border-white/50 border-t-transparent"
              aria-hidden="true"
            />
            กำลังบันทึก...
          </>
        ) : (
          "บันทึกสถานะ"
        )}
      </button>
    </form>
  );
}
