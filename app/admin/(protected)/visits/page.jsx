import Link from "next/link";
import { Suspense } from "react";
import { getAdminUrlBuilders } from "@/lib/admin-urls";
import { formatThaiDateTime } from "@/lib/format";
import { PROJECT_TAG } from "@/lib/project-tag";
import { getRegisterVisitStats } from "@/lib/register-visits";
import {
  getVisitEntryPointLabel,
  resolveVisitRange,
  VISIT_RANGES,
} from "@/lib/visit-tracking";

export const instant = false;

export const metadata = {
  title: "สถิติการเข้าชมหน้า /register",
};

const numberFormatter = new Intl.NumberFormat("th-TH");

function formatNumber(value) {
  return numberFormatter.format(value);
}

export default function AdminVisitsPage({ searchParams }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">
          ภาพรวมแคมเปญ
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          สถิติการเข้าชมหน้า /register
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
          นับเมื่อหน้า /register โหลดใช้งานจริงในเบราว์เซอร์ของผู้เข้าชม
          โดยแยกจากจำนวนรายการลงทะเบียนที่ส่งสำเร็จ
          และไม่เก็บชื่อ เบอร์โทร หรือข้อมูลจากแบบฟอร์มไว้ในสถิติ
        </p>
      </div>

      <Suspense fallback={<VisitsReportSkeleton />}>
        <VisitsReport searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function VisitsReportSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="กำลังโหลดสถิติการเข้าชม">
      <div className="h-12 animate-pulse rounded-2xl border border-[#c6d9ec] bg-white" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-32 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white" />
        <div className="h-32 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white" />
      </div>
      <div className="h-72 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white" />
      <span className="sr-only">กำลังโหลดสถิติการเข้าชมหน้า /register...</span>
    </div>
  );
}

async function VisitsReport({ searchParams }) {
  const raw = (await searchParams) ?? {};
  const { adminHref } = await getAdminUrlBuilders();
  const visitsHref = adminHref("/admin/visits");
  const rawRange = Array.isArray(raw.range) ? raw.range[0] : raw.range;
  const selectedRange = resolveVisitRange(rawRange);
  const stats = await getRegisterVisitStats(selectedRange, PROJECT_TAG);

  return (
    <>
      <div className="flex flex-col gap-4 rounded-3xl border border-[#c6d9ec] bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="เลือกช่วงเวลาสถิติ" className="flex flex-wrap gap-2">
            {Object.entries(VISIT_RANGES).map(([value, range]) => {
              const active = value === selectedRange;
              return (
                <Link
                  key={value}
                  href={`${visitsHref}?range=${value}`}
                  aria-current={active ? "page" : undefined}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                    active
                      ? "bg-[#0f2e52] text-white shadow-sm"
                      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {range.label}
                </Link>
              );
            })}
          </nav>
          <p className="text-xs leading-6 text-slate-600">
            ช่วงข้อมูล {formatThaiDateTime(stats.from)} –{" "}
            {formatThaiDateTime(stats.to)} น. · เวลาไทย (Asia/Bangkok)
          </p>
        </div>

        <div className="rounded-2xl border border-[#c6d9ec] bg-[#f4f9fe] px-4 py-3 text-xs leading-6 text-slate-700">
          หน้า /register บันทึกสถิติเมื่อ component ฝั่งเบราว์เซอร์ทำงานหลังโหลดหน้า
          จึงไม่นับ prefetch หรือการโหลดหน้าโดยบอทที่ไม่ได้รัน JavaScript ·
          เก็บข้อมูลรายการเข้าชมไม่เกิน {stats.retentionDays} วัน ·
          ตัวเลขผู้เข้าชมไม่ซ้ำเป็นค่าประมาณจาก browser ID แบบสุ่ม
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-3xl border border-[#c6d9ec] bg-white p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold text-slate-700">
            จำนวนครั้งที่เข้าหน้า
          </p>
          <p className="mt-3 text-4xl font-bold tracking-tight text-slate-950">
            {formatNumber(stats.pageViews)}
          </p>
          <p className="mt-2 text-xs leading-6 text-slate-600">
            Page views ในช่วง {stats.rangeLabel} นับซ้ำได้เมื่อเปิดหน้าใหม่
          </p>
        </section>

        <section className="rounded-3xl border border-[#c6d9ec] bg-white p-5 shadow-sm sm:p-6">
          <p className="text-sm font-semibold text-slate-700">
            ผู้เข้าชมไม่ซ้ำโดยประมาณ
          </p>
          <p className="mt-3 text-4xl font-bold tracking-tight text-sky-800">
            {formatNumber(stats.uniqueVisitors)}
          </p>
          <p className="mt-2 text-xs leading-6 text-slate-600">
            ประมาณจาก browser ID แบบสุ่มภายในช่วงเวลาเดียวกัน
            อาจไม่ตรงกับจำนวนบุคคลจริงหากเปลี่ยนอุปกรณ์หรือล้างคุกกี้
          </p>
        </section>
      </div>

      <section className="overflow-hidden rounded-3xl border border-[#c6d9ec] bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-950">
            แยกตามจุดที่เข้าสู่หน้า /register
          </h2>
          <p className="mt-1 text-xs leading-6 text-slate-600">
            แสดงจำนวนครั้งที่เข้าหน้าและผู้เข้าชมไม่ซ้ำโดยประมาณของแต่ละแหล่งที่มา
            โดยผู้เข้าชมคนเดียวกันอาจปรากฏในมากกว่าหนึ่งแหล่งที่มา
          </p>
        </div>

        {stats.breakdown.length === 0 ? (
          <div className="p-10 text-center">
            <h3 className="text-base font-bold text-slate-900">
              ยังไม่มีข้อมูลการเข้าชมในช่วงเวลานี้
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">
              เมื่อมีผู้เข้าชมหน้า /register ข้อมูลจะปรากฏที่นี่
              โดยแยกตามปุ่มหรือลิงก์ที่ใช้เข้าสู่หน้า
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-[720px] w-full divide-y divide-slate-200 text-left text-sm">
              <caption className="sr-only">
                สถิติการเข้าชมหน้า /register แยกตามจุดที่เข้าสู่หน้า
              </caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-600">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold sm:px-6">
                    แหล่งที่เข้าสู่หน้า
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">
                    จำนวนครั้งที่เข้าหน้า
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold">
                    ผู้เข้าชมไม่ซ้ำโดยประมาณ
                  </th>
                  <th scope="col" className="px-5 py-3 text-right font-semibold sm:px-6">
                    สัดส่วนการเข้าหน้า
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.breakdown.map((row) => {
                  const share =
                    stats.pageViews > 0
                      ? (row.pageViews / stats.pageViews) * 100
                      : 0;
                  return (
                    <tr key={row.entryPoint} className="hover:bg-slate-50/70">
                      <th scope="row" className="px-5 py-4 font-medium sm:px-6">
                        <span className="block text-slate-900">
                          {getVisitEntryPointLabel(row.entryPoint)}
                        </span>
                        <span className="mt-0.5 block font-mono text-[11px] font-normal text-slate-500">
                          {row.entryPoint}
                        </span>
                      </th>
                      <td className="whitespace-nowrap px-5 py-4 text-right font-semibold tabular-nums text-slate-950">
                        {formatNumber(row.pageViews)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right tabular-nums text-slate-700">
                        {formatNumber(row.uniqueVisitors)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right tabular-nums text-slate-600 sm:px-6">
                        {share.toLocaleString("th-TH", {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 1,
                        })}
                        %
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
