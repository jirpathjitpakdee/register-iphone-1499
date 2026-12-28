import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmailStatusBadge } from "@/app/admin/_components/email-status-badge";
import { StatusBadge } from "@/app/admin/_components/status-badge";
import { DocumentPasswordReveal } from "@/app/admin/_components/document-password-reveal";
import { DocumentReviewForm } from "@/app/admin/_components/document-review-form";
import { getAdminPublicHref } from "@/lib/admin-urls";
import { getBrandDisplayName } from "@/lib/catalog";
import { EMAIL_SEND_STATUS_META } from "@/lib/email-status";
import {
  formatPhone,
  formatThaiBaht,
  formatThaiDateTime,
} from "@/lib/format";
import {
  DOCUMENT_STATUS_LABEL,
  DOCUMENT_TYPE_META,
  formatFileSize,
} from "@/lib/registration-document-policy";
import { formatThaiNationalId } from "@/lib/thai-national-id";
import { PROJECT_TAG } from "@/lib/project-tag";
import { getRegistrationDetail } from "@/lib/registrations";
import { StatusUpdateForm } from "./status-form";

export const instant = false;

export const metadata = {
  title: "รายละเอียดรายการลงทะเบียน",
};

export default async function AdminRegistrationDetailPage({ params }) {
  const adminHomeHref = await getAdminPublicHref("/admin");

  return (
    <div className="space-y-5">
      <Link
        href={adminHomeHref}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 underline decoration-slate-300 underline-offset-4 transition hover:text-slate-950"
      >
        ← กลับไปรายการลงทะเบียน
      </Link>

      <Suspense fallback={<DetailSkeleton />}>
        <RegistrationDetail params={params} />
      </Suspense>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="กำลังโหลดรายละเอียด">
      <div className="h-24 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="h-96 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white" />
        <div className="h-96 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white" />
      </div>
      <span className="sr-only">กำลังโหลดรายละเอียดรายการ...</span>
    </div>
  );
}

function InfoRow({ label, children }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="w-44 shrink-0 text-xs font-medium text-slate-600">
        {label}
      </dt>
      <dd className="min-w-0 break-words text-sm text-slate-900">
        {children}
      </dd>
    </div>
  );
}

function Card({ title, description, children }) {
  return (
    <section className="rounded-3xl border border-[#c6d9ec] bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-slate-950">{title}</h2>
      {description ? (
        <p className="mt-1 text-xs leading-6 text-slate-600">{description}</p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

async function RegistrationDetail({ params }) {
  const { id } = await params;
  const registration = await getRegistrationDetail(id, PROJECT_TAG);
  if (!registration) notFound();

  return (
    <>
      <div className="rounded-3xl border border-[#c6d9ec] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-600">
              เลขอ้างอิงการลงทะเบียน
            </p>
            <h1 className="mt-1 font-mono text-xl font-bold tracking-wide text-slate-950 sm:text-2xl">
              {registration.referenceCode}
            </h1>
          </div>
          <StatusBadge status={registration.status} />
        </div>
        <p className="mt-3 text-xs leading-6 text-slate-600">
          ลงทะเบียนเมื่อ {formatThaiDateTime(registration.createdAt)} ·
          แก้ไขล่าสุด {formatThaiDateTime(registration.updatedAt)} ·
          รหัสรายการ <span className="font-mono">{registration.id}</span>
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
        <div className="space-y-5">
          <Card title="ข้อมูลผู้สนใจติดต่อ">
            <dl className="divide-y divide-slate-100">
              <InfoRow label="ชื่อ-นามสกุล">
                <span className="font-semibold">
                  {registration.fullName}
                </span>
              </InfoRow>
              <InfoRow label="เลขบัตรประจำตัวประชาชน">
                <span className="font-mono font-semibold">
                  {formatThaiNationalId(registration.nationalId)}
                </span>
              </InfoRow>
              <InfoRow label="เบอร์โทรศัพท์">
                <a
                  href={`tel:${registration.phone}`}
                  className="font-mono font-semibold text-sky-700 underline-offset-2 hover:underline"
                >
                  {formatPhone(registration.phone)}
                </a>
              </InfoRow>
              <InfoRow label="อีเมล">
                {registration.email ? (
                  <a
                    href={`mailto:${registration.email}`}
                    className="break-all font-semibold text-sky-700 underline-offset-2 hover:underline"
                  >
                    {registration.email}
                  </a>
                ) : (
                  "ไม่ระบุ (รายการก่อนเปิดใช้การยืนยันอีเมล)"
                )}
              </InfoRow>
              <InfoRow label="พื้นที่/สาขาที่สะดวก">
                {registration.branch ?? "ไม่ระบุ"}
              </InfoRow>
            </dl>
          </Card>

          <Card
            title="ข้อเสนอที่เลือกลงทะเบียน"
            description="ข้อมูลนี้บันทึกจากแคตตาล็อกของระบบ ณ เวลาที่ส่งแบบฟอร์ม"
          >
            <dl className="divide-y divide-slate-100">
              <InfoRow label="แบรนด์">
                {getBrandDisplayName(registration.brand)}
              </InfoRow>
              <InfoRow label="รุ่น">{registration.model}</InfoRow>
              <InfoRow label="รหัสข้อเสนอ">
                <span className="font-mono text-xs">
                  {registration.offerCode}
                </span>
              </InfoRow>
              <InfoRow label="แพ็กเกจ">
                {registration.packageName}{" "}
                <span className="font-mono text-xs text-slate-600">
                  ({registration.packageCode})
                </span>
              </InfoRow>
              <InfoRow label="ค่างวดเริ่มต้น">
                {registration.monthlyPrice !== null
                  ? `${formatThaiBaht(registration.monthlyPrice)} บาท/เดือน`
                  : "ไม่ระบุ"}
              </InfoRow>
              <InfoRow label="เงินดาวน์">
                {registration.downPayment !== null
                  ? `${formatThaiBaht(registration.downPayment)} บาท`
                  : "ไม่ระบุ"}
              </InfoRow>
              <InfoRow label="ระยะเวลาผ่อน">
                {registration.installmentMonths != null
                  ? `${registration.installmentMonths} เดือน`
                  : "ไม่ระบุ"}
              </InfoRow>
              <InfoRow label="ดอกเบี้ย">
                {registration.interestRate != null
                  ? `${registration.interestRate}%`
                  : "ไม่ระบุ"}
              </InfoRow>
              <InfoRow label="ความจุ / สี">
                {[
                  registration.storage
                    ? `ความจุ ${registration.storage}`
                    : null,
                  registration.color ? `สี ${registration.color}` : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "ยังไม่ระบุ (ยืนยันกับลูกค้า)"}
              </InfoRow>
            </dl>
          </Card>

          <Card title="ความยินยอมและที่มาของรายการ">
            <dl className="divide-y divide-slate-100">
              <InfoRow label="ประกาศความเป็นส่วนตัว">
                ฉบับที่ {registration.consentVersion} · ให้ความยินยอมเมื่อ{" "}
                {formatThaiDateTime(registration.consentedAt)}
              </InfoRow>
              <InfoRow label="ความยินยอมทางการตลาด">
                {registration.marketingConsent
                  ? `ยินยอม${
                      registration.marketingConsentedAt
                        ? ` (${formatThaiDateTime(registration.marketingConsentedAt)})`
                        : ""
                    }`
                  : "ไม่ยินยอม"}
              </InfoRow>
              <InfoRow label="ช่องทางที่รู้จักแคมเปญ">
                {registration.source ?? "ไม่ระบุ"}
              </InfoRow>
              <InfoRow label="รหัสแคมเปญ">
                {registration.campaignCode ?? "ไม่ระบุ"}
              </InfoRow>
            </dl>
          </Card>

          <Card
            title="เอกสารประกอบการลงทะเบียน"
            description="ดูหรือดาวน์โหลดได้เฉพาะเจ้าหน้าที่ที่เข้าสู่ระบบ และผู้สมัครยืนยันอีเมลแล้วเท่านั้น การเข้าถึงทุกครั้งจะถูกบันทึกไว้"
          >
            {registration.documentsLocked ? (
              <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                เอกสารแนบจะเปิดให้ดูและดาวน์โหลดได้หลังจากผู้สมัครยืนยันอีเมลสำเร็จแล้ว
              </p>
            ) : registration.documents.length === 0 ? (
              <p className="text-sm text-slate-600">ไม่มีเอกสารแนบ</p>
            ) : (
              <ul className="space-y-4">
                {registration.documents.map((document) => {
                  const meta = DOCUMENT_TYPE_META[document.type];
                  const downloadable = document.status === "UPLOADED";
                  return (
                    <li
                      key={document.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">
                            {meta?.label ?? document.type}
                          </p>
                          <p className="mt-1 break-all text-sm font-semibold text-slate-950">
                            {document.fileName}
                          </p>
                          <p className="mt-1 text-xs leading-5 text-slate-600">
                            {formatFileSize(document.sizeBytes)} ·{" "}
                            {document.mimeType}
                            {document.uploadedAt
                              ? ` · อัปโหลดเมื่อ ${formatThaiDateTime(document.uploadedAt)}`
                              : ""}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                            document.status === "UPLOADED"
                              ? "bg-emerald-50 text-emerald-800 ring-emerald-600/20"
                              : document.status === "REJECTED"
                                ? "bg-rose-50 text-rose-800 ring-rose-600/20"
                                : "bg-sky-50 text-sky-800 ring-sky-600/20"
                          }`}
                        >
                          {DOCUMENT_STATUS_LABEL[document.status] ??
                            document.status}
                        </span>
                      </div>

                      {document.rejectionReason ? (
                        <p className="mt-2 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-900">
                          หมายเหตุ: {document.rejectionReason}
                        </p>
                      ) : null}

                      {downloadable ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <a
                            href={`/api/admin/registration-documents/${encodeURIComponent(document.id)}/download`}
                            className="inline-flex items-center justify-center rounded-xl bg-[#0f2e52] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#17406e]"
                          >
                            ดาวน์โหลดเอกสาร
                          </a>
                        </div>
                      ) : null}

                      {document.type === "STATEMENT" &&
                      document.status === "UPLOADED" ? (
                        document.hasStatementPassword ? (
                          <DocumentPasswordReveal documentId={document.id} />
                        ) : (
                          <p className="mt-2 text-xs text-slate-600">
                            ไม่ได้ระบุรหัสเปิด Statement
                          </p>
                        )
                      ) : null}

                      {document.status === "UPLOADED" ||
                      document.status === "REJECTED" ? (
                        <div className="mt-3 border-t border-slate-200 pt-3">
                          <DocumentReviewForm
                            registrationId={registration.id}
                            documentId={document.id}
                            status={document.status}
                          />
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-5">
          <StatusUpdateForm
            registrationId={registration.id}
            currentStatus={registration.status}
          />

          <Card
            title="การยืนยันอีเมล"
            description="แยกจากสถานะงานของเจ้าหน้าที่ด้านบน"
          >
            <dl className="divide-y divide-slate-100">
              <InfoRow label="สถานะยืนยันอีเมล">
                <EmailStatusBadge
                  status={registration.emailConfirmationStatus}
                />
              </InfoRow>
              <InfoRow label="เวลาที่ยืนยันอีเมล">
                {registration.emailConfirmedAt
                  ? formatThaiDateTime(registration.emailConfirmedAt)
                  : "ยังไม่ยืนยัน"}
              </InfoRow>
              <InfoRow label="ลิงก์ยืนยันหมดอายุ">
                {registration.emailConfirmationExpiresAt
                  ? formatThaiDateTime(
                      registration.emailConfirmationExpiresAt,
                    )
                  : "ไม่ระบุ"}
              </InfoRow>
              <InfoRow label="สถานะการส่งอีเมล">
                {registration.confirmationEmailSendStatus ? (
                  <span
                    className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                      EMAIL_SEND_STATUS_META[
                        registration.confirmationEmailSendStatus
                      ]?.className ??
                      "bg-slate-100 text-slate-700 ring-slate-500/20"
                    }`}
                  >
                    {EMAIL_SEND_STATUS_META[
                      registration.confirmationEmailSendStatus
                    ]?.label ?? registration.confirmationEmailSendStatus}
                  </span>
                ) : (
                  "ไม่ระบุ"
                )}
              </InfoRow>
              <InfoRow label="ส่งคำขอสำเร็จล่าสุด">
                {registration.confirmationEmailSentAt
                  ? formatThaiDateTime(registration.confirmationEmailSentAt)
                  : "ยังไม่มี"}
              </InfoRow>
              <InfoRow label="ลองส่งล่าสุด">
                {registration.confirmationEmailLastAttemptAt
                  ? formatThaiDateTime(
                      registration.confirmationEmailLastAttemptAt,
                    )
                  : "ยังไม่มี"}
              </InfoRow>
            </dl>
          </Card>

          <Card
            title="ประวัติการเปลี่ยนสถานะ"
            description="เรียงจากล่าสุดไปเก่าสุด"
          >
            {registration.history.length === 0 ? (
              <p className="text-sm text-slate-600">ยังไม่มีประวัติการเปลี่ยนสถานะ</p>
            ) : (
              <ol className="space-y-4">
                {registration.history.map((item) => (
                  <li
                    key={item.id}
                    className="relative border-l border-slate-200 pl-4"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-400 ring-4 ring-white"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={item.newStatus} />
                      <span className="text-xs text-slate-600">
                        {item.oldStatus
                          ? `เปลี่ยนจากสถานะเดิม`
                          : "สถานะเริ่มต้น"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600">
                      {formatThaiDateTime(item.createdAt)} · โดย{" "}
                      <span className="font-medium text-slate-700">
                        {item.changedByName}
                      </span>
                    </p>
                    {item.note ? (
                      <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-5 text-slate-700">
                        {item.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
