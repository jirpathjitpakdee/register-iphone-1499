"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BRANCH_OPTIONS, CAMPAIGN } from "@/lib/catalog";
import { isValidEmail, MAX_EMAIL_LENGTH, normalizeEmail } from "@/lib/email";
import { initialRegistrationState } from "@/lib/registration-form";
import {
  DocumentUploadCancelledError,
  DocumentUploadError,
  uploadRegistrationDocument,
} from "@/lib/registration-document-upload";
import { validateThaiNationalId } from "@/lib/thai-national-id";
import { IconArrowRight } from "./icons";
import { RegistrationDocumentFields } from "./registration-document-fields";
import { TurnstileWidget } from "./turnstile-widget";

const inputBase =
  "w-full rounded-xl border bg-white px-4 py-3 text-base text-slate-900 shadow-sm transition placeholder:text-slate-500 focus:outline-none focus:ring-4";

function inputClassName(hasError) {
  return `${inputBase} ${
    hasError
      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
      : "border-slate-300 focus:border-blue-800 focus:ring-blue-100"
  }`;
}

function createEmptyDocumentSlot(slot) {
  return {
    slot,
    file: null,
    status: "idle",
    progress: 0,
    token: null,
    error: "",
  };
}

function createEmptyDocumentSlots() {
  return {
    idCard: createEmptyDocumentSlot("idCard"),
    statement: createEmptyDocumentSlot("statement"),
  };
}

export function RegistrationForm({
  selection,
  source,
  campaignCode,
  submissionKey,
  turnstileSiteKey,
}) {
  const [state, setState] = useState(initialRegistrationState);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);
  const router = useRouter();
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef(null);
  const [submissionKeyValue] = useState(submissionKey);

  const [fullName, setFullName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [nationalIdError, setNationalIdError] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [resendPending, setResendPending] = useState(false);
  const [resendFeedback, setResendFeedback] = useState("");
  const [resendError, setResendError] = useState("");
  const [branch, setBranch] = useState("");
  const [privacyConsent, setPrivacyConsent] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [documentSlots, setDocumentSlots] = useState(createEmptyDocumentSlots);
  const [documentFieldErrors, setDocumentFieldErrors] = useState({});
  const [statementPassword, setStatementPassword] = useState("");
  const documentUploadAttemptRef = useRef({ idCard: 0, statement: 0 });
  const documentUploadXhrRef = useRef({ idCard: null, statement: null });

  const summaryRef = useRef(null);
  const baseId = useId();
  const nameId = `${baseId}-fullName`;
  const nationalIdFieldId = `${baseId}-nationalId`;
  const phoneId = `${baseId}-phone`;
  const emailId = `${baseId}-email`;
  const branchId = `${baseId}-branch`;
  const privacyId = `${baseId}-privacy`;
  const marketingId = `${baseId}-marketing`;

  const errors = state.fieldErrors ?? {};
  const nationalIdMessage = nationalIdError || errors.nationalId;
  const emailMessage = emailError || errors.email;

  useEffect(() => {
    if (state.status === "error") {
      summaryRef.current?.focus();
    }
  }, [state]);

  useEffect(() => {
    const attempts = documentUploadAttemptRef.current;
    const xhrs = documentUploadXhrRef.current;
    return () => {
      attempts.idCard += 1;
      attempts.statement += 1;
      xhrs.idCard?.abort?.();
      xhrs.statement?.abort?.();
    };
  }, []);

  const uploadingDocuments =
    documentSlots.idCard.status === "uploading" ||
    documentSlots.statement.status === "uploading";
  const documentsReady =
    documentSlots.idCard.status === "uploaded" &&
    documentSlots.statement.status === "uploaded" &&
    Boolean(documentSlots.idCard.token) &&
    Boolean(documentSlots.statement.token);
  const submitDisabled =
    pending ||
    !selection ||
    !selection.installmentMonths ||
    !selection.installment ||
    !turnstileToken ||
    uploadingDocuments ||
    !documentsReady;

  const handleTurnstileToken = useCallback((token) => {
    setTurnstileToken(token);
  }, []);

  function clearDocumentFieldError(kind) {
    setDocumentFieldErrors((previous) => {
      if (!(kind in previous)) return previous;
      const next = { ...previous };
      delete next[kind];
      return next;
    });
  }

  async function startDocumentUpload(kind, file) {
    const attempt = documentUploadAttemptRef.current[kind] + 1;
    documentUploadAttemptRef.current[kind] = attempt;
    documentUploadXhrRef.current[kind]?.abort?.();
    documentUploadXhrRef.current[kind] = null;
    clearDocumentFieldError(kind);

    setDocumentSlots((previous) => ({
      ...previous,
      [kind]: {
        ...createEmptyDocumentSlot(kind),
        file,
        status: "uploading",
      },
    }));

    try {
      const uploaded = await uploadRegistrationDocument({
        type: kind === "idCard" ? "ID_CARD" : "STATEMENT",
        file,
        onProgress: (progress) => {
          if (documentUploadAttemptRef.current[kind] !== attempt) return;
          setDocumentSlots((previous) => {
            const current = previous[kind];
            if (!current || current.status !== "uploading") return previous;
            return {
              ...previous,
              [kind]: { ...current, progress },
            };
          });
        },
        onXhr: (xhr) => {
          if (documentUploadAttemptRef.current[kind] === attempt) {
            documentUploadXhrRef.current[kind] = xhr;
          }
        },
      });
      if (documentUploadAttemptRef.current[kind] !== attempt) return;
      documentUploadXhrRef.current[kind] = null;
      setDocumentSlots((previous) => ({
        ...previous,
        [kind]: {
          ...previous[kind],
          file,
          status: "uploaded",
          progress: 100,
          token: uploaded.uploadToken,
          error: "",
        },
      }));
    } catch (error) {
      if (documentUploadAttemptRef.current[kind] !== attempt) return;
      documentUploadXhrRef.current[kind] = null;
      if (error instanceof DocumentUploadCancelledError) return;
      const message =
        error instanceof DocumentUploadError
          ? error.message
          : "อัปโหลดเอกสารไม่สำเร็จ กรุณาลองใหม่อีกครั้ง";
      setDocumentSlots((previous) => ({
        ...previous,
        [kind]: {
          ...previous[kind],
          status: "error",
          progress: 0,
          token: null,
          error: message,
        },
      }));
    }
  }

  function handleSelectDocument(kind, file) {
    startDocumentUpload(kind, file);
  }

  function handleRemoveDocument(kind) {
    documentUploadAttemptRef.current[kind] += 1;
    documentUploadXhrRef.current[kind]?.abort?.();
    documentUploadXhrRef.current[kind] = null;
    clearDocumentFieldError(kind);
    setDocumentSlots((previous) => ({
      ...previous,
      [kind]: createEmptyDocumentSlot(kind),
    }));
  }

  function handleRetryDocument(kind) {
    const file = documentSlots[kind]?.file;
    if (file) startDocumentUpload(kind, file);
  }

  function handleStatementPasswordChange(value) {
    setStatementPassword(value);
    clearDocumentFieldError("statementPassword");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (submittingRef.current) return;
    if (!selection || !selection.installmentMonths || !selection.installment) {
      setState({
        status: "error",
        message: !selection
          ? "กรุณาเลือกรุ่นและแพ็กเกจก่อนส่งข้อมูล"
          : "กรุณาเลือกระยะเวลาผ่อนก่อนส่งข้อมูล",
      });
      return;
    }

    const nationalIdValidationError = validateThaiNationalId(nationalId);
    if (nationalIdValidationError) {
      setNationalIdError(nationalIdValidationError);
      setState({
        status: "error",
        message: nationalIdValidationError,
      });
      return;
    }
    setNationalIdError("");

    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) {
      setEmailError("กรุณากรอกอีเมล");
      setState({ status: "error", message: "กรุณากรอกอีเมล" });
      return;
    }
    if (
      normalizedEmail.length > MAX_EMAIL_LENGTH ||
      !isValidEmail(normalizedEmail)
    ) {
      const message = "กรุณากรอกอีเมลให้ถูกต้อง เช่น name@example.com";
      setEmailError(message);
      setState({ status: "error", message });
      return;
    }
    setEmailError("");

    if (uploadingDocuments) {
      setState({
        status: "error",
        message: "กรุณารอการอัปโหลดเอกสารให้เสร็จก่อนส่งข้อมูล",
      });
      return;
    }
    if (!documentsReady) {
      const documentErrors = {};
      if (
        documentSlots.idCard.status !== "uploaded" ||
        !documentSlots.idCard.token
      ) {
        documentErrors.idCard = "กรุณาอัปโหลดรูปบัตรประชาชน";
      }
      if (
        documentSlots.statement.status !== "uploaded" ||
        !documentSlots.statement.token
      ) {
        documentErrors.statement =
          "กรุณาอัปโหลด Statement ย้อนหลัง 6 เดือน";
      }
      setDocumentFieldErrors((previous) => ({
        ...previous,
        ...documentErrors,
      }));
      setState({
        status: "error",
        message: "กรุณาแนบเอกสารประกอบการลงทะเบียนให้ครบถ้วน",
      });
      return;
    }

    if (!turnstileToken) {
      const message = "กรุณายืนยันว่าท่านไม่ใช่ระบบอัตโนมัติก่อนส่งข้อมูล";
      setState({ status: "error", message });
      return;
    }

    submittingRef.current = true;
    setPending(true);
    setState({ status: "idle" });
    setResendFeedback("");
    setResendError("");

    const formData = new FormData(event.currentTarget);
    const payload = {
      fullName,
      nationalId,
      phone,
      email: normalizedEmail,
      brand: selection.brandId,
      modelId: selection.model.id,
      packageCode: selection.pkg.code,
      installmentMonths: selection.installmentMonths,
      branch,
      privacyConsent,
      marketingConsent,
      source,
      campaignCode,
      submissionKey: submissionKeyValue,
      website: String(formData.get("website") ?? ""),
      turnstileToken,
      documentTokens: {
        idCard: documentSlots.idCard.token,
        statement: documentSlots.statement.token,
      },
      statementPassword: statementPassword || undefined,
    };

    let succeeded = false;
    try {
      const response = await fetch("/api/registrations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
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
        result?.status === "pending_confirmation"
      ) {
        succeeded = true;
        setStatementPassword("");
        setDocumentFieldErrors({});
        setState({
          status: "pending_confirmation",
          message:
            "ส่งลิงก์ยืนยันไปยังอีเมลที่กรอกแล้ว กรุณาตรวจสอบกล่องจดหมายหรือโฟลเดอร์สแปม",
          email: normalizedEmail,
        });
        return;
      }

      if (
        response.ok &&
        result?.ok === true &&
        result?.status === "confirmed" &&
        typeof result.referenceCode === "string"
      ) {
        succeeded = true;
        setStatementPassword("");
        setDocumentFieldErrors({});
        router.replace(
          `/success?ref=${encodeURIComponent(result.referenceCode)}&confirmed=1`,
        );
        return;
      }

      const fieldErrors =
        result?.fieldErrors &&
        typeof result.fieldErrors === "object" &&
        !Array.isArray(result.fieldErrors)
          ? result.fieldErrors
          : undefined;
      const message =
        typeof result?.message === "string" && result.message
          ? result.message
          : "ไม่สามารถส่งข้อมูลได้ กรุณาลองใหม่อีกครั้ง";
      const code =
        typeof result?.code === "string" && result.code
          ? result.code
          : undefined;
      if (fieldErrors) {
        const documentErrors = {};
        if (typeof fieldErrors.idCard === "string") {
          documentErrors.idCard = fieldErrors.idCard;
        }
        if (typeof fieldErrors.statement === "string") {
          documentErrors.statement = fieldErrors.statement;
        }
        if (typeof fieldErrors.statementPassword === "string") {
          documentErrors.statementPassword = fieldErrors.statementPassword;
        }
        if (Object.keys(documentErrors).length > 0) {
          setDocumentFieldErrors((previous) => ({
            ...previous,
            ...documentErrors,
          }));
          setDocumentSlots((previous) => {
            const next = { ...previous };
            for (const kind of ["idCard", "statement"]) {
              if (documentErrors[kind]) {
                documentUploadAttemptRef.current[kind] += 1;
                documentUploadXhrRef.current[kind]?.abort?.();
                documentUploadXhrRef.current[kind] = null;
                next[kind] = {
                  ...previous[kind],
                  status: "error",
                  progress: 0,
                  token: null,
                  error: "",
                };
              }
            }
            return next;
          });
        }
      }
      setState({ status: "error", message, fieldErrors, code });
    } catch {
      setState({
        status: "error",
        message:
          "ไม่สามารถเชื่อมต่อระบบได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง",
      });
    } finally {
      submittingRef.current = false;
      if (!succeeded) {
        setPending(false);
        setTurnstileToken("");
        turnstileRef.current?.reset();
      }
    }
  }

  async function handleResend() {
    if (resendPending || !state.email) return;
    setResendPending(true);
    setResendFeedback("");
    setResendError("");
    try {
      const response = await fetch("/api/registrations/resend-confirmation", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ email: state.email }),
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
        setResendFeedback(
          typeof result.message === "string" && result.message
            ? result.message
            : "หากอีเมลนี้มีรายการที่ยังไม่ยืนยัน ระบบได้ส่งลิงก์ยืนยันใหม่แล้ว กรุณาตรวจสอบกล่องจดหมายและโฟลเดอร์สแปม",
        );
      } else {
        setResendError(
          typeof result?.message === "string" && result.message
            ? result.message
            : "ไม่สามารถขอลิงก์ยืนยันใหม่ได้ กรุณาลองใหม่อีกครั้ง",
        );
      }
    } catch {
      setResendError(
        "ไม่สามารถเชื่อมต่อระบบได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง",
      );
    } finally {
      setResendPending(false);
    }
  }

  if (state.status === "pending_confirmation") {
    return (
      <div className="rounded-3xl border border-[#c6d9ec] bg-white p-5 text-slate-900 shadow-2xl shadow-blue-900/15 sm:p-8">
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-blue-200 bg-[#e2ecf7]/70 p-5 sm:p-6"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-800">
            สถานะ: ยังลงทะเบียนไม่สำเร็จ
          </p>
          <h3 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            รอการยืนยันอีเมล
          </h3>
          <p className="mt-3 text-sm leading-7 text-slate-700 sm:text-base">
            ระบบได้ส่งลิงก์ยืนยันไปยัง{" "}
            <span className="break-all font-semibold text-slate-950">
              {state.email}
            </span>{" "}
            แล้ว กรุณาเปิดอีเมลและยืนยันภายใน 30 นาที
            หากไม่ยืนยันภายใน 30 นาที การลงทะเบียนจะยังไม่สำเร็จ
          </p>
          <ul className="mt-4 list-disc space-y-1.5 pl-5 text-xs leading-6 text-slate-600">
            <li>ลิงก์ยืนยันมีอายุ 30 นาทีและใช้ได้ครั้งเดียว</li>
            <li>
              นับสิทธิ์ตามลำดับผู้ที่ยืนยันอีเมลก่อนและผ่านเงื่อนไข จนครบ 99 เครื่อง
              รายการที่ยังไม่ยืนยันอีเมลจะไม่ถูกนับและไม่ถูกนำไปพิจารณา
              จึงควรยืนยันทันที (การยืนยันก่อนไม่รับประกันว่าจะได้เครื่อง ต้องผ่านเงื่อนไขด้วย)
            </li>
            <li>
              หากไม่พบอีเมล กรุณาตรวจสอบโฟลเดอร์สแปมหรือโปรโมชัน
              หรือขอลิงก์ยืนยันใหม่ด้านล่าง
            </li>
            <li>
              หากต้องการแก้ไขข้อมูลหลังส่งคำขอแล้ว
              กรุณาติดต่อเจ้าหน้าที่ที่{" "}
              <a
                href={`mailto:${CAMPAIGN.contactEmail}`}
                className="break-all font-semibold text-blue-800 underline underline-offset-2"
              >
                {CAMPAIGN.contactEmail}
              </a>
            </li>
          </ul>
        </div>

        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={handleResend}
            disabled={resendPending}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#b9d0e6] bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-[#e2ecf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {resendPending
              ? "กำลังส่งคำขอ..."
              : "ไม่ได้รับอีเมล? ขอลิงก์ยืนยันใหม่"}
          </button>
          {resendFeedback ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-sm leading-6 text-emerald-900"
            >
              {resendFeedback}
            </p>
          ) : null}
          {resendError ? (
            <p
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 p-3 text-sm leading-6 text-rose-900"
            >
              {resendError}
            </p>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex flex-1 items-center justify-center rounded-full border border-[#b9d0e6] bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-[#e2ecf7]"
          >
            กลับไปหน้าแคมเปญ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#c6d9ec] bg-white p-5 text-slate-900 shadow-2xl shadow-blue-900/15 sm:p-8">
      <div className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-600">
          แบบฟอร์มลงทะเบียน
        </p>
        <h3 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
          กรอกข้อมูลเพื่อให้เจ้าหน้าที่ติดต่อกลับ
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          ฟอร์มนี้คือลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ ไม่ใช่การจองเครื่อง
          กรุณาเตรียมรูปบัตรประชาชนและ Statement ย้อนหลัง 6 เดือนให้พร้อมก่อนกรอก
          เราเก็บเฉพาะข้อมูลที่จำเป็นต่อการติดต่อเรื่องข้อเสนอนี้
          ได้แก่ ชื่อ-นามสกุล เลขบัตรประชาชน 13 หลัก เบอร์โทร อีเมล
          รูปบัตรประชาชนด้านหน้า Statement ย้อนหลัง 6 เดือน
          และรหัสเปิด Statement (ถ้ามี) รายละเอียดทั้งหมดอยู่ในประกาศความเป็นส่วนตัว
          หลังส่งข้อมูล ระบบจะส่งลิงก์ยืนยันไปยังอีเมลของท่าน
          และการลงทะเบียนจะเสร็จสมบูรณ์เมื่อกดยืนยันภายใน 30 นาที
          นับสิทธิ์ตามลำดับผู้ที่ยืนยันอีเมลก่อนและผ่านเงื่อนไข จนครบ 99 เครื่อง
          รายการที่ยังไม่ยืนยันอีเมลจะไม่ถูกนับและไม่ถูกนำไปพิจารณา
          (การยืนยันก่อนไม่รับประกันว่าจะได้เครื่อง ต้องผ่านเงื่อนไขด้วย)
        </p>
      </div>

      <div
        ref={summaryRef}
        tabIndex={-1}
        aria-live="polite"
        role={state.status === "error" ? "alert" : undefined}
        className={
          state.status === "error" && state.message
            ? "mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
            : "sr-only"
        }
      >
        {state.status === "error" && state.message ? (
          <p className="font-semibold">{state.message}</p>
        ) : null}
      </div>

      {state.status === "error" && state.code === "identity_conflict" ? (
        <div className="mb-6 space-y-3 rounded-2xl border border-blue-200 bg-[#e2ecf7]/70 p-4 text-sm leading-6 text-slate-800">
          <p>
            หากคุณเป็นเจ้าของข้อมูลนี้และยังไม่ได้ยืนยันอีเมล
            สามารถขอลิงก์ยืนยันใหม่ได้โดยไม่ต้องกรอกแบบฟอร์มนี้ซ้ำ
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link
              href="/register/confirm"
              className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#0f2e52] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#17406e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2e52]"
            >
              ขอลิงก์ยืนยันใหม่
            </Link>
            <a
              href={`mailto:${CAMPAIGN.contactEmail}`}
              className="inline-flex flex-1 items-center justify-center rounded-xl border border-[#b9d0e6] bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-[#e2ecf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            >
              ติดต่อเจ้าหน้าที่
            </a>
          </div>
        </div>
      ) : null}

      {state.status === "error" && state.code === "submission_conflict" ? (
        <div className="mb-6 rounded-2xl border border-blue-200 bg-[#e2ecf7]/70 p-4 text-sm leading-6 text-slate-800">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="font-semibold text-blue-800 underline underline-offset-2 hover:text-blue-950"
          >
            โหลดหน้าใหม่เพื่อเริ่มคำขอใหม่
          </button>
        </div>
      ) : null}

      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={pending}
        className="space-y-5"
      >
        {selection ? (
          <>
            <input type="hidden" name="brand" value={selection.brandId} />
            <input type="hidden" name="modelId" value={selection.model.id} />
            <input
              type="hidden"
              name="packageCode"
              value={selection.pkg.code}
            />
            <input
              type="hidden"
              name="installmentMonths"
              value={selection.installmentMonths ?? ""}
            />
          </>
        ) : null}
        <input type="hidden" name="source" value={source} />
        <input type="hidden" name="campaignCode" value={campaignCode} />
        <input
          type="hidden"
          name="submissionKey"
          value={submissionKeyValue}
        />

        {/* Honeypot for bots; hidden from users and assistive technology. */}
        <div className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
          <label htmlFor={`${baseId}-website`}>เว็บไซต์ (ห้ามกรอก)</label>
          <input
            id={`${baseId}-website`}
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
          />
        </div>

        <div>
          <label
            htmlFor={nameId}
            className="block text-sm font-semibold text-slate-800"
          >
            ชื่อ-นามสกุล{" "}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id={nameId}
            name="fullName"
            type="text"
            required
            autoComplete="name"
            maxLength={100}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            placeholder="เช่น สมชาย ใจดี"
            aria-invalid={Boolean(errors.fullName)}
            aria-describedby={
              errors.fullName ? `${nameId}-error` : `${nameId}-hint`
            }
            className={`mt-2 ${inputClassName(Boolean(errors.fullName))}`}
          />
          <p id={`${nameId}-hint`} className="mt-1.5 text-xs text-slate-600">
            กรอกชื่อและนามสกุลจริงเพื่อให้เจ้าหน้าที่ติดต่อได้ถูกต้อง
          </p>
          {errors.fullName ? (
            <p
              id={`${nameId}-error`}
              className="mt-1.5 text-sm font-medium text-rose-700"
            >
              {errors.fullName}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={nationalIdFieldId}
            className="block text-sm font-semibold text-slate-800"
          >
            เลขบัตรประจำตัวประชาชน{" "}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id={nationalIdFieldId}
            name="nationalId"
            type="text"
            inputMode="numeric"
            required
            autoComplete="off"
            maxLength={17}
            value={nationalId}
            onChange={(event) => {
              const value = event.target.value;
              setNationalId(value);
              if (nationalIdError && !validateThaiNationalId(value)) {
                setNationalIdError("");
              }
              if (errors.nationalId) {
                setState((previous) =>
                  previous.status === "error" ? { status: "idle" } : previous,
                );
              }
            }}
            onBlur={(event) => {
              const value = event.target.value;
              setNationalIdError(
                value.trim() ? (validateThaiNationalId(value) ?? "") : "",
              );
            }}
            placeholder="1-2345-67890-12-3"
            aria-invalid={Boolean(nationalIdMessage)}
            aria-describedby={
              nationalIdMessage
                ? `${nationalIdFieldId}-error`
                : `${nationalIdFieldId}-hint`
            }
            className={`mt-2 ${inputClassName(Boolean(nationalIdMessage))}`}
          />
          <p
            id={`${nationalIdFieldId}-hint`}
            className="mt-1.5 text-xs text-slate-600"
          >
            ตัวเลข 13 หลัก
          </p>
          {nationalIdMessage ? (
            <p
              id={`${nationalIdFieldId}-error`}
              className="mt-1.5 text-sm font-medium text-rose-700"
            >
              {nationalIdMessage}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={phoneId}
            className="block text-sm font-semibold text-slate-800"
          >
            เบอร์โทรศัพท์มือถือ{" "}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id={phoneId}
            name="phone"
            type="tel"
            inputMode="tel"
            required
            autoComplete="tel"
            maxLength={20}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="081-234-5678"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={
              errors.phone ? `${phoneId}-error` : `${phoneId}-hint`
            }
            className={`mt-2 ${inputClassName(Boolean(errors.phone))}`}
          />
          <p id={`${phoneId}-hint`} className="mt-1.5 text-xs text-slate-600">
            เบอร์มือถือไทย 10 หลัก ใช้สำหรับให้เจ้าหน้าที่ติดต่อกลับเท่านั้น
          </p>
          {errors.phone ? (
            <p
              id={`${phoneId}-error`}
              className="mt-1.5 text-sm font-medium text-rose-700"
            >
              {errors.phone}
            </p>
          ) : null}
        </div>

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
            required
            autoComplete="email"
            maxLength={MAX_EMAIL_LENGTH}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              if (emailError) setEmailError("");
              if (errors.email) {
                setState((previous) =>
                  previous.status === "error" ? { status: "idle" } : previous,
                );
              }
            }}
            onBlur={(event) => {
              const value = normalizeEmail(event.target.value);
              setEmailError(
                !value
                  ? ""
                  : value.length > MAX_EMAIL_LENGTH || !isValidEmail(value)
                    ? "กรุณากรอกอีเมลให้ถูกต้อง เช่น name@example.com"
                    : "",
              );
            }}
            placeholder="name@example.com"
            aria-invalid={Boolean(emailMessage)}
            aria-describedby={
              emailMessage ? `${emailId}-error` : `${emailId}-hint`
            }
            className={`mt-2 ${inputClassName(Boolean(emailMessage))}`}
          />
          <p id={`${emailId}-hint`} className="mt-1.5 text-xs text-slate-600">
            ใช้สำหรับส่งลิงก์ยืนยันการลงทะเบียน ลิงก์มีอายุ 30
            นาทีและใช้ได้ครั้งเดียว
          </p>
          {emailMessage ? (
            <p
              id={`${emailId}-error`}
              className="mt-1.5 text-sm font-medium text-rose-700"
            >
              {emailMessage}
            </p>
          ) : null}
        </div>

        {/* <div>
          <label
            htmlFor={branchId}
            className="block text-sm font-semibold text-slate-800"
          >
            พื้นที่หรือสาขาที่สะดวก{" "}
            <span className="font-normal text-slate-600">(ไม่บังคับ)</span>
          </label>
          <select
            id={branchId}
            name="branch"
            value={branch}
            onChange={(event) => setBranch(event.target.value)}
            aria-invalid={Boolean(errors.branch)}
            aria-describedby={
              errors.branch ? `${branchId}-error` : `${branchId}-hint`
            }
            className={`mt-2 ${inputClassName(Boolean(errors.branch))}`}
          >
            <option value="">ไม่ระบุ / ให้เจ้าหน้าที่แนะนำ</option>
            {BRANCH_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <p id={`${branchId}-hint`} className="mt-1.5 text-xs text-slate-600">
            ใช้เพื่อให้เจ้าหน้าที่แนะนำช่องทางหรือสาขาที่เหมาะสม
          </p>
          {errors.branch ? (
            <p
              id={`${branchId}-error`}
              className="mt-1.5 text-sm font-medium text-rose-700"
            >
              {errors.branch}
            </p>
          ) : null}
        </div> */}

        <RegistrationDocumentFields
          slots={documentSlots}
          statementPassword={statementPassword}
          fieldErrors={documentFieldErrors}
          disabled={pending}
          onSelectFile={handleSelectDocument}
          onRemoveFile={handleRemoveDocument}
          onRetryUpload={handleRetryDocument}
          onStatementPasswordChange={handleStatementPasswordChange}
        />

        <fieldset className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <legend className="sr-only">ความยินยอม</legend>

          <p className="mb-4 text-sm leading-6 text-slate-700">
            ผู้สมัครต้องมีอายุ 18 ปีบริบูรณ์ขึ้นไป ใช้เอกสารและเบอร์ในนามของตนเอง
            และจองสิทธิ์ได้ 1 เครื่องต่อ 1 ท่าน (อายุต่ำกว่า 20 ปี
            ต้องได้รับความยินยอมจากผู้แทนโดยชอบธรรมก่อนทำสัญญา)
          </p>

          <div className="flex items-start gap-3">
            <input
              id={privacyId}
              type="checkbox"
              name="privacyConsent"
              required
              checked={privacyConsent}
              onChange={(event) => setPrivacyConsent(event.target.checked)}
              aria-invalid={Boolean(errors.privacyConsent)}
              aria-describedby={
                errors.privacyConsent ? `${privacyId}-error` : undefined
              }
              className="mt-0.5 h-5 w-5 shrink-0 accent-blue-800"
            />
            <label
              htmlFor={privacyId}
              className="text-sm leading-6 text-slate-700"
            >
              ข้าพเจ้าได้อ่านและยอมรับ{" "}
              <a
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-slate-950 underline decoration-slate-400 underline-offset-2 hover:decoration-slate-900"
              >
                ประกาศความเป็นส่วนตัว
              </a>{" "}
              และ{" "}
              <a
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-slate-950 underline decoration-slate-400 underline-offset-2 hover:decoration-slate-900"
              >
                เงื่อนไขแคมเปญ
              </a>{" "}
              และยินยอมให้ NEXT ETT เก็บและใช้ชื่อ-นามสกุล เลขบัตรประชาชน เบอร์โทร
              อีเมล รูปบัตรประชาชน และ Statement ย้อนหลัง 6 เดือน
              (รวมรหัสเปิดไฟล์ ถ้ามี) เพื่อยืนยันตัวตน ตรวจสอบคุณสมบัติ
              พิจารณาอนุมัติ ติดต่อกลับเรื่องข้อเสนอนี้
              และส่งอีเมลยืนยันการลงทะเบียน{" "}
              <span className="text-rose-600" aria-hidden="true">
                *
              </span>
            </label>
          </div>
          {errors.privacyConsent ? (
            <p
              id={`${privacyId}-error`}
              className="ml-8 mt-1.5 text-sm font-medium text-rose-700"
            >
              {errors.privacyConsent}
            </p>
          ) : null}

          <div className="my-4 h-px bg-slate-200" />

          <div className="flex items-start gap-3">
            <input
              id={marketingId}
              type="checkbox"
              name="marketingConsent"
              checked={marketingConsent}
              onChange={(event) => setMarketingConsent(event.target.checked)}
              aria-describedby={`${marketingId}-hint`}
              className="mt-0.5 h-5 w-5 shrink-0 accent-blue-800"
            />
            <div>
              <label
                htmlFor={marketingId}
                className="text-sm leading-6 text-slate-700"
              >
                ข้าพเจ้ายินยอมรับข่าวสาร โปรโมชัน และข้อเสนอทางการตลาดเพิ่มเติม
                (ไม่บังคับ)
              </label>
              <p
                id={`${marketingId}-hint`}
                className="mt-1 text-xs leading-5 text-slate-600"
              >
                การไม่เลือกข้อนี้ไม่กระทบการลงทะเบียนจองสิทธิ์ในครั้งนี้
                และสามารถถอนความยินยอมได้ภายหลัง
              </p>
            </div>
          </div>
        </fieldset>

        <TurnstileWidget
          ref={turnstileRef}
          siteKey={turnstileSiteKey}
          action="register"
          onTokenChange={handleTurnstileToken}
        />

        {!selection ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            ยังไม่ได้เลือกรุ่นและแพ็กเกจ{" "}
            <a
              href="#choose-device"
              className="font-semibold underline underline-offset-2"
            >
              ไปเลือกข้อเสนอก่อนส่งข้อมูล
            </a>
          </div>
        ) : !selection.installmentMonths ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            ยังไม่ได้เลือกระยะเวลาผ่อน{" "}
            <a
              href="#installment-months"
              className="font-semibold underline underline-offset-2"
            >
              ไปเลือกระยะเวลาผ่อนก่อนส่งข้อมูล
            </a>
          </div>
        ) : null}

        {submitDisabled && !pending ? (
          <p
            id="submit-help"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm leading-6 text-amber-950"
          >
            ยังส่งข้อมูลไม่ได้ เนื่องจาก:
            {!selection
              ? " ยังไม่ได้เลือกรุ่นและแพ็กเกจ;"
              : !selection.installmentMonths
                ? " ยังไม่ได้เลือกระยะเวลาผ่อน;"
                : ""}
            {!documentsReady
              ? uploadingDocuments
                ? " กำลังอัปโหลดเอกสาร;"
                : " ยังไม่ได้แนบและอัปโหลดเอกสารครบทั้งสองรายการ;"
              : ""}
            {!turnstileToken ? " ยังไม่ผ่านการยืนยันความปลอดภัย (ดูสถานะด้านบน)" : ""}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitDisabled}
          aria-describedby={submitDisabled && !pending ? "submit-help turnstile-status" : undefined}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0f2e52] px-6 py-4 text-base font-bold text-white shadow-lg shadow-blue-900/20 transition hover:bg-[#17406e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2e52] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 disabled:shadow-none"
        >
          {pending ? (
            <>
              <span
                className="spinner h-5 w-5 rounded-full border-2 border-white/50 border-t-transparent"
                aria-hidden="true"
              />
              กำลังส่งข้อมูล...
            </>
          ) : uploadingDocuments ? (
            <>
              <span
                className="spinner h-5 w-5 rounded-full border-2 border-white/50 border-t-transparent"
                aria-hidden="true"
              />
              กำลังอัปโหลดเอกสาร...
            </>
          ) : (
            <>
              ส่งข้อมูลลงทะเบียน
              <IconArrowRight className="h-5 w-5" />
            </>
          )}
        </button>
        <p aria-live="polite" className="sr-only">
          {pending ? "กำลังส่งข้อมูล กรุณารอสักครู่" : ""}
        </p>

        <p className="text-center text-xs leading-5 text-slate-600">
          การส่งข้อมูลถือว่าท่านยืนยันว่าข้อมูลถูกต้อง
          และเข้าใจว่านี่คือการลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ
          ไม่ใช่การจองเครื่อง การอนุมัติ หรือการรับเครื่องทันที
          โดยการลงทะเบียนจะสมบูรณ์หลังจากยืนยันอีเมลแล้ว
        </p>
      </form>
    </div>
  );
}
