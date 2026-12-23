import Link from "next/link";
import { Suspense } from "react";
import { EmailStatusBadge } from "@/app/admin/_components/email-status-badge";
import { StatusBadge } from "@/app/admin/_components/status-badge";
import { getAdminUrlBuilders } from "@/lib/admin-urls";
import { BRANDS } from "@/lib/catalog";
import {
  EMAIL_CONFIRMATION_STATUSES,
  EMAIL_CONFIRMATION_STATUS_META,
} from "@/lib/email-status";
import { formatThaiDateTime } from "@/lib/format";
import { PROJECT_TAG } from "@/lib/project-tag";
import {
  listRegistrations,
  parseAdminListSearchParams,
} from "@/lib/registrations";
import {
  REGISTRATION_STATUSES,
  STATUS_META,
} from "@/lib/status";

export const instant = false;

export const metadata = {
  title: "รายการลงทะเบียน",
};

const BRAND_OPTIONS = BRANDS.map((brand) => ({
  value: brand.id,
  label: brand.displayName,
}));

const MODEL_OPTIONS = Array.from(
  new Set(BRANDS.flatMap((brand) => brand.models.map((model) => model.model))),
);

const PACKAGE_OPTIONS = Array.from(
  new Map(
    BRANDS.flatMap((brand) =>
      brand.models.flatMap((model) =>
        model.packages.map((pkg) => [pkg.code, pkg.name]),
      ),
    ),
  ).entries(),
).map(([value, label]) => ({ value, label }));

function buildPageHref(params, page, basePath = "/admin") {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.status) qs.set("status", params.status);
  if (params.emailStatus) qs.set("emailStatus", params.emailStatus);
  if (params.brand) qs.set("brand", params.brand);
  if (params.model) qs.set("model", params.model);
  if (params.packageCode) qs.set("packageCode", params.packageCode);
  if (params.dateFrom) qs.set("dateFrom", params.dateFrom);
  if (params.dateTo) qs.set("dateTo", params.dateTo);
  if (page > 1) qs.set("page", String(page));
  const query = qs.toString();
  return query ? `${basePath}?${query}` : basePath;
}

const inputClassName =
  "mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-sm placeholder:text-slate-500 focus:border-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-100";

export default function AdminRegistrationsPage({ searchParams }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">
          ภาพรวมแคมเปญ
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          รายการลงทะเบียน
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          ค้นหาและติดตามรายการลงทะเบียนย้อนหลัง
          เบอร์โทรในรายการทั่วไปจะแสดงแบบปิดบังบางส่วน
          กรุณาเข้าดูรายละเอียดเฉพาะเมื่อจำเป็นต่อการติดต่อลูกค้าเท่านั้น
        </p>
      </div>

      <Suspense fallback={<RegistrationListSkeleton />}>
        <RegistrationList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function RegistrationListSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="กำลังโหลดรายการ">
      <div className="h-44 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white" />
      <div className="h-72 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white" />
      <span className="sr-only">กำลังโหลดรายการลงทะเบียน...</span>
    </div>
  );
}

async function RegistrationList({ searchParams }) {
  const raw = await searchParams;
  const { adminHref } = await getAdminUrlBuilders();
  const adminHomeHref = adminHref("/admin");
  const params = parseAdminListSearchParams(raw);
  const data = await listRegistrations(
    {
      q: params.q || undefined,
      status: params.status || undefined,
      emailStatus: params.emailStatus || undefined,
      brand: params.brand || undefined,
      model: params.model || undefined,
      packageCode: params.packageCode || undefined,
      dateFrom: params.dateFrom || undefined,
      dateTo: params.dateTo || undefined,
      page: params.page,
    },
    PROJECT_TAG,
  );

  const hasFilters = Boolean(
    params.q ||
      params.status ||
      params.emailStatus ||
      params.brand ||
      params.model ||
      params.packageCode ||
      params.dateFrom ||
      params.dateTo,
  );
  const firstItemNumber =
    data.total === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const lastItemNumber = Math.min(
    data.page * data.pageSize,
    data.total,
  );

  return (
    <>
      <form
        action={adminHomeHref}
        method="get"
        className="rounded-3xl border border-[#c6d9ec] bg-white p-5 shadow-sm sm:p-6"
        aria-label="ค้นหาและกรองรายการลงทะเบียน"
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label
              htmlFor="filter-q"
              className="block text-xs font-semibold text-slate-700"
            >
              ค้นหา
            </label>
            <input
              id="filter-q"
              name="q"
              type="search"
              maxLength={80}
              defaultValue={params.q}
              placeholder="เลขอ้างอิง ชื่อ-นามสกุล เบอร์โทร หรืออีเมล"
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="filter-status"
              className="block text-xs font-semibold text-slate-700"
            >
              สถานะ
            </label>
            <select
              id="filter-status"
              name="status"
              defaultValue={params.status}
              className={inputClassName}
            >
              <option value="">ทุกสถานะ</option>
              {REGISTRATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_META[status].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-email-status"
              className="block text-xs font-semibold text-slate-700"
            >
              สถานะยืนยันอีเมล
            </label>
            <select
              id="filter-email-status"
              name="emailStatus"
              defaultValue={params.emailStatus}
              className={inputClassName}
            >
              <option value="">ทุกสถานะอีเมล</option>
              {EMAIL_CONFIRMATION_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {EMAIL_CONFIRMATION_STATUS_META[status].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-brand"
              className="block text-xs font-semibold text-slate-700"
            >
              แบรนด์
            </label>
            <select
              id="filter-brand"
              name="brand"
              defaultValue={params.brand}
              className={inputClassName}
            >
              <option value="">ทุกแบรนด์</option>
              {BRAND_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-model"
              className="block text-xs font-semibold text-slate-700"
            >
              รุ่น
            </label>
            <select
              id="filter-model"
              name="model"
              defaultValue={params.model}
              className={inputClassName}
            >
              <option value="">ทุกรุ่น</option>
              {MODEL_OPTIONS.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-package"
              className="block text-xs font-semibold text-slate-700"
            >
              แพ็กเกจ
            </label>
            <select
              id="filter-package"
              name="packageCode"
              defaultValue={params.packageCode}
              className={inputClassName}
            >
              <option value="">ทุกแพ็กเกจ</option>
              {PACKAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-date-from"
              className="block text-xs font-semibold text-slate-700"
            >
              ลงทะเบียนตั้งแต่
            </label>
            <input
              id="filter-date-from"
              name="dateFrom"
              type="date"
              defaultValue={params.dateFrom}
              className={inputClassName}
            />
          </div>

          <div>
            <label
              htmlFor="filter-date-to"
              className="block text-xs font-semibold text-slate-700"
            >
              ถึงวันที่
            </label>
            <input
              id="filter-date-to"
              name="dateTo"
              type="date"
              defaultValue={params.dateTo}
              className={inputClassName}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            className="rounded-xl bg-[#0f2e52] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#17406e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2e52]"
          >
            ค้นหาและกรอง
          </button>
          {hasFilters ? (
            <Link
              href={adminHomeHref}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              ล้างตัวกรอง
            </Link>
          ) : null}
          <p className="text-xs text-slate-600">
            ช่วงวันที่อ้างอิงเวลาไทย (Asia/Bangkok)
          </p>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600" aria-live="polite">
          {data.total === 0 ? (
            "ไม่พบรายการ"
          ) : (
            <>
              แสดงรายการที่{" "}
              <span className="font-semibold text-slate-900">
                {firstItemNumber}–{lastItemNumber}
              </span>{" "}
              จากทั้งหมด{" "}
              <span className="font-semibold text-slate-900">
                {data.total.toLocaleString("th-TH")}
              </span>{" "}
              รายการ · หน้า {Math.min(data.page, data.totalPages)} จาก{" "}
              {data.totalPages}
            </>
          )}
        </p>
        {hasFilters ? (
          <p className="text-xs text-slate-600">กำลังแสดงผลตามตัวกรองที่เลือก</p>
        ) : null}
      </div>

      {data.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-base font-bold text-slate-900">
            {data.total > 0
              ? "หน้านี้ไม่มีรายการ"
              : hasFilters
                ? "ไม่พบรายการที่ตรงกับตัวกรอง"
                : "ยังไม่มีรายการลงทะเบียน"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
            {data.total > 0
              ? "หน้าที่ต้องการอยู่นอกช่วงข้อมูลที่มี กรุณากลับไปหน้าแรกของผลลัพธ์"
              : hasFilters
                ? "ลองตรวจสอบคำค้นหาหรือล้างตัวกรองบางรายการแล้วค้นหาอีกครั้ง"
                : "เมื่อมีลูกค้าส่งแบบฟอร์มลงทะเบียน รายการจะปรากฏที่นี่"}
          </p>
          {data.total > 0 ? (
            <Link
              href={buildPageHref(params, 1, adminHomeHref)}
              className="mt-5 inline-flex rounded-xl bg-[#0f2e52] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#17406e]"
            >
              ไปหน้าแรกของผลลัพธ์
            </Link>
          ) : hasFilters ? (
            <Link
              href={adminHomeHref}
              className="mt-5 inline-flex rounded-xl bg-[#0f2e52] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#17406e]"
            >
              ล้างตัวกรองทั้งหมด
            </Link>
          ) : null}
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-3xl border border-[#c6d9ec] bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <caption className="sr-only">
                  ตารางรายการลงทะเบียน เรียงจากใหม่ไปเก่า
                </caption>
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      เลขอ้างอิง
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      วันที่ลงทะเบียน
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      ชื่อ-นามสกุล
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      เบอร์โทร
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      แบรนด์ / รุ่น
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      แพ็กเกจ
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      สถานะ
                    </th>
                    <th scope="col" className="px-4 py-3 font-semibold">
                      ยืนยันอีเมล
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">
                      รายละเอียด
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <Link
                          href={adminHref(`/admin/registrations/${row.id}`)}
                          className="font-mono text-xs font-semibold text-sky-700 underline-offset-2 hover:underline"
                        >
                          {row.referenceCode}
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-xs text-slate-600">
                        {formatThaiDateTime(row.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {row.fullName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-slate-600">
                        {row.phoneMasked}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-medium text-slate-900">
                          {row.model}
                        </div>
                        <div className="text-xs text-slate-600">
                          {BRAND_OPTIONS.find(
                            (option) => option.value === row.brand,
                          )?.label ?? row.brand}
                        </div>
                      </td>
                      <td
                        className="max-w-[190px] truncate px-4 py-3.5 text-slate-600"
                        title={row.packageName}
                      >
                        {row.packageName}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusBadge status={row.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <EmailStatusBadge
                          status={row.emailConfirmationStatus}
                        />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <Link
                          href={adminHref(`/admin/registrations/${row.id}`)}
                          className="inline-flex rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          เปิดดู
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <ul className="space-y-3 md:hidden">
            {data.items.map((row) => (
              <li
                key={row.id}
                className="rounded-2xl border border-[#c6d9ec] bg-white p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link
                    href={adminHref(`/admin/registrations/${row.id}`)}
                    className="font-mono text-xs font-semibold text-sky-700 underline-offset-2 hover:underline"
                  >
                    {row.referenceCode}
                  </Link>
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <StatusBadge status={row.status} />
                    <EmailStatusBadge status={row.emailConfirmationStatus} />
                  </div>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">
                  {row.fullName}
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-600">
                  {row.phoneMasked}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                  <div>
                    <dt className="text-slate-600">รุ่น</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {row.model}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-600">แพ็กเกจ</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">
                      {row.packageName}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-600">สถานะยืนยันอีเมล</dt>
                    <dd className="mt-0.5 text-slate-700">
                      <EmailStatusBadge status={row.emailConfirmationStatus} />
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-slate-600">วันที่ลงทะเบียน</dt>
                    <dd className="mt-0.5 text-slate-700">
                      {formatThaiDateTime(row.createdAt)}
                    </dd>
                  </div>
                </dl>
                <Link
                  href={adminHref(`/admin/registrations/${row.id}`)}
                  className="mt-3 flex w-full items-center justify-center rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  เปิดดูรายละเอียด
                </Link>
              </li>
            ))}
          </ul>

          {data.totalPages > 1 ? (
            <nav
              aria-label="การแบ่งหน้า"
              className="flex items-center justify-between gap-3"
            >
              {data.page > 1 ? (
                <Link
                  href={buildPageHref(
                    params,
                    Math.min(data.page - 1, data.totalPages),
                    adminHomeHref,
                  )}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  ← ก่อนหน้า
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-400"
                >
                  ← ก่อนหน้า
                </span>
              )}
              <span className="text-xs text-slate-600">
                หน้า {Math.min(data.page, data.totalPages)} /{" "}
                {data.totalPages}
              </span>
              {data.page < data.totalPages ? (
                <Link
                  href={buildPageHref(params, data.page + 1, adminHomeHref)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  ถัดไป →
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-400"
                >
                  ถัดไป →
                </span>
              )}
            </nav>
          ) : null}
        </>
      )}
    </>
  );
}
