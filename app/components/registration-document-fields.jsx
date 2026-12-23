"use client";

import { useId, useRef } from "react";
import {
  DOCUMENT_TYPE_META,
  MAX_STATEMENT_PASSWORD_LENGTH,
  formatFileSize,
} from "@/lib/registration-document-policy";

const ACCEPT_BY_TYPE = {
  ID_CARD: ".jpg,.jpeg,.png,image/jpeg,image/png",
  STATEMENT:
    ".pdf,.xls,.xlsx,.csv,application/pdf,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv",
};

const inputClassName =
  "w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 shadow-sm transition placeholder:text-slate-500 focus:border-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-100";

function DocumentSlotField({
  type,
  slot,
  disabled,
  onSelectFile,
  onRemoveFile,
  onRetryUpload,
  serverError,
}) {
  const baseId = useId();
  const inputRef = useRef(null);
  const inputId = `${baseId}-${slot.slot}`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const meta = DOCUMENT_TYPE_META[type];
  const errorMessage = slot.error || serverError || "";
  const uploading = slot.status === "uploading";
  const uploaded = slot.status === "uploaded";
  const hasFile = Boolean(slot.file);
  const inputDisabled = disabled || uploading;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="block text-sm font-semibold text-slate-800"
      >
        {meta.label}{" "}
        <span className="text-rose-600" aria-hidden="true">
          *
        </span>
      </label>
      <p id={hintId} className="mt-1 text-xs leading-5 text-slate-600">
        {meta.description} ขนาดไม่เกิน {meta.maxSizeLabel}
      </p>

      <div className="relative mt-2">
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={ACCEPT_BY_TYPE[type]}
          disabled={inputDisabled}
          aria-required="true"
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={errorMessage ? `${errorId} ${hintId}` : hintId}
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) onSelectFile(slot.slot, file);
          }}
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          className={`inline-flex min-h-11 items-center justify-center rounded-lg bg-[#0f2e52] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#17406e] peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-blue-700 peer-focus-visible:ring-2 peer-focus-visible:ring-white ${
            inputDisabled
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer"
          }`}
        >
          {type === "ID_CARD" ? "เลือกไฟล์รูปบัตรประชาชน" : "เลือกไฟล์ Statement"}
        </label>
      </div>

      {hasFile ? (
      <div className="mt-2 rounded-2xl border border-dashed border-slate-300 bg-white p-3 sm:p-4">
        {(
          <div className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="break-all text-sm font-semibold text-slate-950">
                  {slot.file.name}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {formatFileSize(slot.file.size)}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRemoveFile(slot.slot)}
                  disabled={uploading}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  ลบไฟล์
                </button>
              </div>
            </div>

            <div aria-live="polite">
              {uploading ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-blue-800">
                    กำลังอัปโหลด... {slot.progress}%
                  </p>
                  <div
                    role="progressbar"
                    aria-label={`ความคืบหน้าการอัปโหลด${meta.label}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={slot.progress}
                    className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
                  >
                    <div
                      className="h-full rounded-full bg-blue-700 transition-[width]"
                      style={{ width: `${slot.progress}%` }}
                    />
                  </div>
                </div>
              ) : uploaded ? (
                <p className="text-xs font-semibold text-emerald-800">
                  อัปโหลดไฟล์{meta.label}สำเร็จ พร้อมส่งแบบฟอร์ม
                </p>
              ) : slot.status === "error" ? (
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold text-rose-800">
                    อัปโหลดไม่สำเร็จ
                  </p>
                  <button
                    type="button"
                    onClick={() => onRetryUpload(slot.slot)}
                    disabled={disabled}
                    className="min-h-11 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-900 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    ลองอัปโหลดใหม่
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
      ) : null}

      {errorMessage ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 text-sm font-medium text-rose-700"
        >
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

export function RegistrationDocumentFields({
  slots,
  statementPassword,
  fieldErrors,
  disabled,
  onSelectFile,
  onRemoveFile,
  onRetryUpload,
  onStatementPasswordChange,
}) {
  const baseId = useId();
  const passwordId = `${baseId}-statement-password`;
  const passwordError = fieldErrors?.statementPassword;

  return (
    <fieldset className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
      <legend className="px-1 text-base font-bold text-slate-950">
        เอกสารประกอบการลงทะเบียน
      </legend>
      <p className="mt-1 text-xs leading-6 text-slate-600">
        ข้อมูลและเอกสารใช้เพื่อการตรวจสอบคำขอเท่านั้น{" "}
        <a
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-slate-950 underline decoration-slate-400 underline-offset-2 hover:decoration-slate-900"
        >
          ประกาศความเป็นส่วนตัว
        </a>
      </p>

      <div className="mt-4 space-y-5">
        <DocumentSlotField
          type="ID_CARD"
          slot={slots.idCard}
          disabled={disabled}
          onSelectFile={onSelectFile}
          onRemoveFile={onRemoveFile}
          onRetryUpload={onRetryUpload}
          serverError={fieldErrors?.idCard}
        />

        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">
          กรุณาอัปโหลด Statement ย้อนหลัง 6 เดือน
        </div>

        <DocumentSlotField
          type="STATEMENT"
          slot={slots.statement}
          disabled={disabled}
          onSelectFile={onSelectFile}
          onRemoveFile={onRemoveFile}
          onRetryUpload={onRetryUpload}
          serverError={fieldErrors?.statement}
        />

        <div>
          <label
            htmlFor={passwordId}
            className="block text-sm font-semibold text-slate-800"
          >
            รหัสเปิด Statement{" "}
            <span className="font-normal text-slate-600">(ไม่บังคับ)</span>
          </label>
          <input
            id={passwordId}
            name="statementPassword"
            type="password"
            autoComplete="off"
            spellCheck={false}
            maxLength={MAX_STATEMENT_PASSWORD_LENGTH}
            value={statementPassword}
            onChange={(event) =>
              onStatementPasswordChange(event.target.value)
            }
            placeholder="กรอกเมื่อไฟล์ Statement มีรหัสผ่าน"
            aria-invalid={Boolean(passwordError)}
            aria-describedby={
              passwordError ? `${passwordId}-error` : `${passwordId}-hint`
            }
            className={`mt-2 ${inputClassName} ${
              passwordError ? "border-rose-400" : ""
            }`}
          />
          <p
            id={`${passwordId}-hint`}
            className="mt-1.5 text-xs leading-5 text-slate-600"
          >
            กรอกเฉพาะเมื่อไฟล์มีรหัสผ่าน ระบบเก็บรหัสนี้แบบเข้ารหัสและแสดงเฉพาะเจ้าหน้าที่ที่ได้รับสิทธิ์หลังยืนยันอีเมลแล้ว
          </p>
          {passwordError ? (
            <p
              id={`${passwordId}-error`}
              role="alert"
              className="mt-1.5 text-sm font-medium text-rose-700"
            >
              {passwordError}
            </p>
          ) : null}
        </div>
      </div>

      <p className="mt-4 text-xs leading-5 text-slate-600">
        ต้องอัปโหลดเอกสารครบทั้ง 2 รายการและอัปโหลดสำเร็จจึงจะส่งแบบฟอร์มได้
        ไฟล์ที่อัปโหลดแล้วแต่ไม่ได้ส่งแบบฟอร์มจะถูกลบออกจากระบบตามนโยบาย
      </p>
    </fieldset>
  );
}
