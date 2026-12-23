"use client";

import { useActionState, useRef, useState } from "react";
import { revealStatementPasswordAction } from "@/app/actions/admin";
import { initialDocumentActionState } from "@/lib/admin-action-state";

export function DocumentPasswordReveal({ documentId }) {
  const [state, formAction, pending] = useActionState(
    revealStatementPasswordAction,
    initialDocumentActionState,
  );
  const [hidden, setHidden] = useState(false);
  const messageRef = useRef(null);
  const password = state.status === "success" ? state.password : null;
  const showPassword = Boolean(password) && !hidden;

  return (
    <div className="mt-2">
      <form
        action={formAction}
        onSubmit={() => setHidden(false)}
        className="inline"
      >
        <input type="hidden" name="documentId" value={documentId} />
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending
            ? "กำลังตรวจสอบ..."
            : showPassword
              ? "แสดงรหัสอีกครั้ง"
              : "แสดงรหัสเปิด Statement"}
        </button>
      </form>

      <div
        ref={messageRef}
        tabIndex={-1}
        aria-live="polite"
        role={state.status === "error" ? "alert" : "status"}
        className="mt-2 text-xs leading-5"
      >
        {state.status === "error" ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-900">
            {state.message}
          </p>
        ) : state.status === "success" ? (
          <div className="space-y-2">
            {showPassword ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                <p className="font-semibold text-amber-950">
                  รหัสเปิด Statement
                </p>
                <code className="mt-1 block break-all font-mono text-sm font-bold text-slate-950">
                  {password}
                </code>
                <button
                  type="button"
                  onClick={() => setHidden(true)}
                  className="mt-2 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                >
                  ซ่อนรหัส
                </button>
              </div>
            ) : null}
            <p className="text-slate-600">{state.message}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
