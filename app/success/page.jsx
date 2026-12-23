import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { Suspense } from "react";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconIdCard,
  IconPhone,
  IconShield,
} from "@/app/components/icons";
import { ScrollToTop } from "@/app/components/scroll-to-top";
import { CAMPAIGN } from "@/lib/catalog";

export const metadata = {
  title: "ผลการลงทะเบียน",
  description:
    "ผลการยืนยันอีเมลและการลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ เจ้าหน้าที่จะติดต่อกลับเพื่อแจ้งเงื่อนไขและตรวจสอบคุณสมบัติ",
  robots: { index: false, follow: false },
};

const REFERENCE_PATTERN = /^REG-\d{8}-[A-Z0-9]{6}$/;

export default function SuccessPage({ searchParams }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#e2ecf7] px-4 py-10 text-slate-900 sm:px-6 sm:py-16">
      {/* <div className="hero-glow absolute inset-0" aria-hidden="true" /> */}
      <div className="" aria-hidden="true" />
      <div className="relative mx-auto max-w-2xl">
        <ScrollToTop />
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg text-slate-950"
          aria-label="NEXT ETT กลับหน้าแคมเปญ"
        >
          <BrandLogo />
        </Link>

        <Suspense fallback={<SuccessSkeleton />}>
          <SuccessContent searchParams={searchParams} />
        </Suspense>

        <p className="mt-8 flex flex-wrap items-center justify-center gap-x-3 text-center text-xs leading-6 text-slate-600">
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-blue-900"
          >
            ประกาศความเป็นส่วนตัว
          </Link>{" "}
          ·{" "}
          <Link
            href="/terms"
            className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-blue-900"
          >
            เงื่อนไขและข้อกำหนด
          </Link>
        </p>
      </div>
    </div>
  );
}

function SuccessSkeleton() {
  return (
    <div
      className="mt-8 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white p-8"
      aria-label="กำลังโหลดข้อมูลการลงทะเบียน"
    >
      <div className="h-14 w-14 rounded-full bg-[#c6d9ec]/70" />
      <div className="mt-6 h-7 w-2/3 rounded bg-[#c6d9ec]/70" />
      <div className="mt-3 h-4 w-full rounded bg-[#c6d9ec]/70" />
      <div className="mt-2 h-4 w-4/5 rounded bg-[#c6d9ec]/70" />
    </div>
  );
}

async function SuccessContent({ searchParams }) {
  const params = await searchParams;
  const raw = Array.isArray(params.ref) ? params.ref[0] : params.ref;
  const rawConfirmed = Array.isArray(params.confirmed)
    ? params.confirmed[0]
    : params.confirmed;
  const confirmed = rawConfirmed === "1";
  const reference =
    typeof raw === "string" && REFERENCE_PATTERN.test(raw) ? raw : null;

  if (!reference) {
    return (
      <div className="mt-8 rounded-3xl border border-amber-300/80 bg-white p-6 shadow-sm shadow-blue-900/5 sm:p-8">
        <h1 className="text-balance text-2xl font-bold text-slate-950">
          <span className="inline-block">ไม่พบเลขอ้างอิง</span>
          <span className="inline-block">การลงทะเบียน</span>
        </h1>
        <p className="mt-3 text-sm leading-7 text-slate-600">
          ลิงก์นี้อาจไม่สมบูรณ์หรือเลขอ้างอิงไม่ถูกต้อง
          หากท่านเพิ่งส่งแบบฟอร์ม กรุณาตรวจสอบอีเมลยืนยันการลงทะเบียน
          หรือติดต่อ Call Center {CAMPAIGN.callCenter} หรืออีเมล{" "}
          <a
            href={`mailto:${CAMPAIGN.contactEmail}`}
            className="font-medium text-blue-800 underline underline-offset-4 hover:text-blue-950"
          >
            {CAMPAIGN.contactEmail}
          </a>{" "}
          อย่าส่งแบบฟอร์มซ้ำ
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0f2e52] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#17406e]"
        >
          กลับไปหน้าแคมเปญ
          <IconArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  return (
    <>
      <section className="animate-fade-up mt-8 rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-2xl shadow-blue-900/10 sm:p-8">
        {confirmed ? (
          <span className="grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20">
            <IconCheck className="h-7 w-7" />
          </span>
        ) : (
          <span className="grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-600/20">
            <IconClock className="h-7 w-7" />
          </span>
        )}
        <h1 className="mt-6 text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
          {confirmed
            ? "ลงทะเบียนสำเร็จ"
            : (
                <>
                  <span className="inline-block">กรุณายืนยันอีเมล</span>
                  <span className="inline-block">เพื่อให้การลงทะเบียน</span>
                  <span className="inline-block">เสร็จสมบูรณ์</span>
                </>
              )}
        </h1>
        <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
          {confirmed
            ? "ยืนยันอีเมลและลงทะเบียนเรียบร้อยแล้ว "
            : "กรุณาเปิดลิงก์ในอีเมลที่ส่งถึงท่านภายใน 30 นาที หากไม่พบอีเมล ให้ตรวจสอบโฟลเดอร์สแปมหรือโปรโมชัน นับสิทธิ์ตามลำดับผู้ที่ยืนยันอีเมลก่อนและผ่านเงื่อนไข จนครบ 99 เครื่อง รายการที่ยังไม่ยืนยันอีเมลจะไม่ถูกนับและไม่ถูกนำไปพิจารณา (ต้องผ่านเงื่อนไขด้วย) "}
          ขอบคุณที่สนใจข้อเสนอในแคมเปญ {CAMPAIGN.organizer}{" "}
          เจ้าหน้าที่จะติดต่อกลับผ่าน Call Center {CAMPAIGN.callCenter}{" "}
          {CAMPAIGN.contactHours}{" "}
          เพื่อตรวจสอบคุณสมบัติและแจ้งเงื่อนไข
        </p>
        <p className="mt-3 text-sm leading-7 text-slate-700">
          การลงทะเบียนนี้คือ “ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ”
          ไม่ใช่การจองเครื่อง การอนุมัติ หรือการทำสัญญา
        </p>
        <p className="mt-3 text-sm leading-7 text-slate-700">
          เจ้าหน้าที่ไม่ขอรหัส OTP รหัสผ่าน หรือให้โอนเงินก่อนทำสัญญา
          หากไม่แน่ใจ ให้วางสายแล้วโทร Call Center {CAMPAIGN.callCenter}
        </p>

        {/* <div className="mt-6 rounded-2xl border border-blue-200 bg-[#e2ecf7]/70 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-blue-800/80">
                เลขอ้างอิงการลงทะเบียน
              </p>
              <p className="mt-1 font-mono text-lg font-bold tracking-wide text-slate-950 sm:text-xl">
                {reference}
              </p>
            </div>
            <CopyReferenceButton value={reference} />
          </div>
          <p className="mt-3 text-xs leading-6 text-slate-600">
            โปรดเก็บเลขอ้างอิงนี้ไว้สำหรับสอบถาม แก้ไข หรือยกเลิกการลงทะเบียน
            กรุณาอย่าส่งต่อเลขอ้างอิงให้ผู้อื่น
          </p>
        </div> */}

        {/* <div
          role="note"
          className="mt-5 rounded-2xl border border-[#c6d9ec] bg-[#f4f9fe] p-4 text-sm leading-7 text-slate-700"
        >
          <strong className="font-semibold text-slate-950">
            การลงทะเบียนนี้ยังไม่ใช่การอนุมัติ:
          </strong>{" "}
          เป็นเพียงการจองสิทธิ์เพื่อขออนุมัติ ไม่ได้ยืนยันการอนุมัติสินเชื่อ การจองเครื่อง
          หรือการรับเครื่องทันที ข้อเสนอจะมีผลเมื่อผ่านการตรวจสอบคุณสมบัติและยืนยันเงื่อนไขเรียบร้อยแล้ว
        </div> */}
      </section>

      <section className="mt-6 rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-sm shadow-blue-900/5 sm:p-8">
        <h2 className="text-lg font-bold text-slate-950">ขั้นตอนถัดไป</h2>
        <ol className="mt-5 space-y-5">
          {/* <li className="flex gap-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#e2ecf7] text-blue-800">
              <IconPhone className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-950">
                เจ้าหน้าที่ติดต่อกลับ
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Call Center {CAMPAIGN.callCenter} {CAMPAIGN.contactHours}{" "}
                กรุณารับสายจากหมายเลขที่อาจไม่คุ้นเคยและตรวจสอบชื่อเจ้าหน้าที่ก่อนให้ข้อมูลเพิ่มเติม
              </p>
            </div>
          </li>
          <li className="flex gap-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-800">
              <IconIdCard className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-950">
                ตรวจสอบคุณสมบัติและเงื่อนไข
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                เตรียมบัตรประชาชนสำหรับการยืนยันตัวตน
                เจ้าหน้าที่จะแจ้งรายละเอียดแพ็กเกจ ค่างวด ค่าใช้จ่ายอื่น
                และเงื่อนไขสัญญาฉบับเต็มหลังผ่านการอนุมัติ ก่อนทำสัญญา
              </p>
            </div>
          </li> */}
          <li className="flex gap-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
              <IconShield className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-slate-950">
                ขั้นตอนหลังลงทะเบียน
              </h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                ยืนยันอีเมล (หากยังไม่ได้ยืนยัน) → ตรวจสอบคุณสมบัติและพิจารณาอนุมัติโดย NEXT ETT
                → แจ้งค่าใช้จ่ายและเงื่อนไขสัญญา → ทำสัญญา
                → จัดส่งเครื่องตั้งแต่เดือนกุมภาพันธ์ 2570
              </p>
            </div>
          </li>
        </ol>
      </section>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#0f2e52] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#17406e]"
        >
          กลับไปหน้าแคมเปญ
        </Link>
        <Link
          href="/#offers"
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-[#b9d0e6] px-6 py-3.5 text-sm font-semibold text-slate-900 transition hover:bg-[#e2ecf7]"
        >
          ดูรายละเอียดข้อเสนอ
          <IconArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* <p className="mt-5 flex items-start justify-center gap-2 text-center text-xs leading-6 text-slate-600">
        <IconClock className="mt-0.5 h-4 w-4 shrink-0" />
        หากต้องการแก้ไขหรือยกเลิกการลงทะเบียน
        
      </p> */}
    </>
  );
}
