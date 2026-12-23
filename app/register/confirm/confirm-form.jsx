"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isValidEmail, MAX_EMAIL_LENGTH, normalizeEmail } from "@/lib/email";
import { IconArrowRight, IconCheck } from "@/app/components/icons";

const inputBase =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-slate-900 shadow-sm transition placeholder:text-slate-500 focus:outline-none focus:ring-4";

function inputClassName(hasError) {
  return `${inputBase} ${
    hasError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
      : "border-slate-300 focus:border-blue-800 focus:ring-blue-100"
  }`;
}

export function ConfirmEmailForm({ token }) {
  const router = useRouter();
  const hasToken = typeof token === "string" && token.length > 0;
  const [pending, setPending] = useState(hasToken);
  const [error, setError] = useState("");
  const [needsNewLink, setNeedsNewLink] = useState(false);
  const submittingRef = useRef(false);
  const autoSubmittedRef = useRef(false);
  const errorRef = useRef(null);

  const confirmEmail = useCallback(async () => {
    if (submittingRef.current || !hasToken) return;

    submittingRef.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/registrations/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ token }),
        credentials: "same-origin",
        cache: "no-store",
      });

      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }

      if (
        response.ok &&
        result?.ok === true &&
        result?.status === "already_confirmed" &&
        typeof result.referenceCode === "string"
      ) {
        const successUrl = `/success?ref=${encodeURIComponent(result.referenceCode)}&confirmed=1`;
        if (typeof window !== "undefined") {
          window.location.replace(successUrl);
        } else {
          router.replace(successUrl);
        }
        return;
      }

      if (
        response.ok &&
        result?.ok === true &&
        result?.status === "confirmed" &&
        typeof result.referenceCode === "string"
      ) {
        const successUrl = `/success?ref=${encodeURIComponent(result.referenceCode)}&confirmed=1`;
        if (typeof window !== "undefined") {
          window.location.replace(successUrl);
        } else {
          router.replace(successUrl);
        }
        return;
      }

      if (result?.reason === "expired" || result?.reason === "invalid") {
        setNeedsNewLink(true);
      }
      const message =
        typeof result?.message === "string" && result.message
          ? result.message
          : "ไม่สามารถยืนยันอีเมลได้ กรุณาลองใหม่อีกครั้ง";
      setError(message);
      requestAnimationFrame(() => errorRef.current?.focus());
    } catch {
      setError(
        "ไม่สามารถเชื่อมต่อระบบได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง",
      );
      requestAnimationFrame(() => errorRef.current?.focus());
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }, [hasToken, router, token]);

  useEffect(() => {
    if (!hasToken || autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;
    void confirmEmail();
  }, [confirmEmail, hasToken]);

  function handleConfirm(event) {
    event.preventDefault();
    void confirmEmail();
  }

  return (
    <div className="mt-8 space-y-6">
      <section className="animate-fade-up rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-2xl shadow-blue-900/10 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-800">
          ยืนยันอีเมลการลงทะเบียน
        </p>
        <h1 className="mt-2 text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {hasToken
            ? error
              ? needsNewLink
                ? "ลิงก์ยืนยันใช้ไม่ได้"
                : "ไม่สามารถยืนยันอีเมลได้"
              : "กำลังยืนยันอีเมล..."
            : "ลิงก์ยืนยันไม่สมบูรณ์"}
        </h1>

        {hasToken ? (
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            {error
              ? needsNewLink
                ? "ลิงก์นี้ใช้ยืนยันอีเมลไม่ได้แล้ว กรุณาขอลิงก์ยืนยันใหม่ด้านล่าง"
                : "ระบบไม่สามารถยืนยันอีเมลจากลิงก์นี้ได้ กรุณาลองยืนยันอีกครั้งหรือขอลิงก์ยืนยันใหม่ด้านล่าง"
              : "ระบบกำลังยืนยันอีเมลและบันทึกการลงทะเบียนให้อัตโนมัติ กรุณารอสักครู่ แล้วระบบจะพาไปหน้าลงทะเบียนสำเร็จ"}
          </p>
        ) : (
          <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
            ไม่พบรหัสยืนยันในลิงก์นี้ กรุณาเปิดลิงก์จากอีเมลอีกครั้ง
            หรือขอลิงก์ยืนยันใหม่ด้านล่าง
          </p>
        )}

        <div
          ref={errorRef}
          tabIndex={-1}
          role={error ? "alert" : undefined}
          aria-live="polite"
          className={
            error
              ? "mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm leading-6 text-rose-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              : "sr-only"
          }
        >
          {error || " "}
        </div>

        {hasToken && error && !needsNewLink ? (
          <form onSubmit={handleConfirm} className="mt-6">
            <button
              type="submit"
              disabled={pending}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0f2e52] px-6 py-4 text-base font-bold text-white shadow-lg shadow-blue-900/20 transition hover:bg-[#17406e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2e52] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 disabled:shadow-none"
            >
              {pending ? (
                <>
                  <span
                    className="spinner h-5 w-5 rounded-full border-2 border-white/50 border-t-transparent"
                    aria-hidden="true"
                  />
                  กำลังยืนยันอีเมล...
                </>
              ) : (
                <>
                  <IconCheck className="h-5 w-5" />
                  ลองยืนยันอีกครั้ง
                </>
              )}
            </button>
          </form>
        ) : hasToken ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#e2ecf7] px-6 py-4 text-base font-bold text-[#0f2e52]"
          >
            <span
              className="spinner h-5 w-5 rounded-full border-2 border-[#0f2e52]/30 border-t-transparent"
              aria-hidden="true"
            />
            กำลังยืนยันอีเมล...
          </div>
        ) : null}

        {needsNewLink ? (
          <p className="mt-4 text-xs leading-6 text-slate-600">
            หากลิงก์หมดอายุหรือถูกใช้ไปแล้ว กรุณาขอลิงก์ใหม่โดยกรอกอีเมลที่ใช้ลงทะเบียนด้านล่าง
          </p>
        ) : null}
      </section>

      <section className="rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-sm shadow-blue-900/5 sm:p-8">
        <h2 className="text-lg font-bold text-slate-950">
          {needsNewLink || !hasToken
            ? "ขอลิงก์ยืนยันใหม่"
            : "ไม่ได้รับอีเมล? ขอลิงก์ยืนยันใหม่"}
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          กรอกอีเมลที่ใช้ลงทะเบียน ระบบจะส่งลิงก์ยืนยันใหม่ให้หากมีรายการที่ยังไม่ยืนยัน
        </p>
        <ResendConfirmationForm />
        <p className="mt-4 text-center text-xs">
          <Link
            href="/register"
            className="inline-flex min-h-11 items-center gap-1 font-semibold text-blue-800 underline underline-offset-4 hover:text-blue-950"
          >
            กลับไปหน้าลงทะเบียน
            <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
        </p>
      </section>
    </div>
  );
}

function ResendConfirmationForm() {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [formError, setFormError] = useState("");
  const emailId = useId();
  const submittingRef = useRef(false);
  const feedbackRef = useRef(null);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;

    const normalized = normalizeEmail(email);
    if (!normalized) {
      setFieldError("กรุณากรอกอีเมล");
      return;
    }
    if (normalized.length > MAX_EMAIL_LENGTH || !isValidEmail(normalized)) {
      setFieldError("กรุณากรอกอีเมลให้ถูกต้อง เช่น name@example.com");
      return;
    }
    setFieldError("");
    setFeedback("");
    setFormError("");

    submittingRef.current = true;
    setPending(true);
    try {
      const response = await fetch("/api/registrations/resend-confirmation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email: normalized }),
        credentials: "same-origin",
        cache: "no-store",
      });
      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }

      if (response.ok && result?.ok === true) {
        setFeedback(
          typeof result.message === "string" && result.message
            ? result.message
            : "หากอีเมลนี้มีรายการที่ยังไม่ยืนยัน ระบบได้ส่งลิงก์ยืนยันใหม่แล้ว กรุณาตรวจสอบกล่องจดหมายและโฟลเดอร์สแปม",
        );
        requestAnimationFrame(() => feedbackRef.current?.focus());
        return;
      }

      const message =
        typeof result?.message === "string" && result.message
          ? result.message
          : "ไม่สามารถขอลิงก์ยืนยันใหม่ได้ กรุณาลองใหม่อีกครั้ง";
      setFormError(message);
      if (result?.fieldErrors?.email) setFieldError(result.fieldErrors.email);
    } catch {
      setFormError(
        "ไม่สามารถเชื่อมต่อระบบได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง",
      );
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  }

  const errorMessage = fieldError || formError;

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
      <div>
        <label
          htmlFor={emailId}
          className="block text-sm font-semibold text-slate-800"
        >
          อีเมล{" "}
          <span className="text-rose-600" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={emailId}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={MAX_EMAIL_LENGTH}
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (fieldError) setFieldError("");
          }}
          placeholder="name@example.com"
          aria-invalid={Boolean(fieldError)}
          aria-describedby={errorMessage ? `${emailId}-error` : undefined}
          className={`mt-2 ${inputClassName(Boolean(fieldError))}`}
        />
        {errorMessage ? (
          <p
            id={`${emailId}-error`}
            role="alert"
            className="mt-1.5 text-sm font-medium text-rose-700"
          >
            {errorMessage}
          </p>
        ) : null}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#b9d0e6] bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-[#e2ecf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "กำลังส่งคำขอ..." : "ขอลิงก์ยืนยันใหม่"}
      </button>
      <div
        ref={feedbackRef}
        tabIndex={-1}
        aria-live="polite"
        className={
          feedback
            ? "rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm leading-6 text-emerald-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            : "sr-only"
        }
      >
        {feedback || " "}
      </div>
    </form>
  );
}
