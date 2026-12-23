"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { loginAction } from "@/app/actions/admin";
import { initialLoginState } from "@/lib/admin-action-state";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialLoginState,
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const alertRef = useRef(null);

  useEffect(() => {
    if (state.error) alertRef.current?.focus();
  }, [state]);

  return (
    <form action={formAction} className="mt-6 space-y-5" noValidate>
      <div
        ref={alertRef}
        tabIndex={-1}
        role={state.error ? "alert" : undefined}
        aria-live="polite"
        className={
          state.error
            ? "rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            : "sr-only"
        }
      >
        {state.error ?? ""}
      </div>

      <div>
        <label
          htmlFor="admin-username"
          className="block text-sm font-semibold text-slate-800"
        >
          ชื่อผู้ใช้
        </label>
        <input
          id="admin-username"
          name="username"
          type="text"
          required
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={80}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
        />
      </div>

      <div>
        <label
          htmlFor="admin-password"
          className="block text-sm font-semibold text-slate-800"
        >
          รหัสผ่าน
        </label>
        <div className="relative mt-2">
          <input
            id="admin-password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            maxLength={200}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 pr-24 text-base text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-100"
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute inset-y-0 right-2 my-auto h-9 rounded-lg px-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
            aria-pressed={showPassword}
          >
            {showPassword ? "ซ่อน" : "แสดง"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0f2e52] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/15 transition hover:bg-[#17406e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2e52] disabled:cursor-not-allowed disabled:bg-slate-400"
      >
        {pending ? (
          <>
            <span
              className="spinner h-4 w-4 rounded-full border-2 border-white/50 border-t-transparent"
              aria-hidden="true"
            />
            กำลังตรวจสอบ...
          </>
        ) : (
          "เข้าสู่ระบบ"
        )}
      </button>
      <p aria-live="polite" className="sr-only">
        {pending ? "กำลังตรวจสอบข้อมูลเข้าสู่ระบบ" : ""}
      </p>
    </form>
  );
}
