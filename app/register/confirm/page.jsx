import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { Suspense } from "react";
import { ScrollToTop } from "@/app/components/scroll-to-top";
import { ConfirmEmailForm } from "./confirm-form";

export const instant = false;

export const metadata = {
  title: "ยืนยันอีเมลการลงทะเบียน",
  description: "ยืนยันอีเมลเพื่อให้การลงทะเบียนจองสิทธิ์เสร็จสมบูรณ์",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{32,128}$/;

function firstParam(params, key) {
  const value = params?.[key];
  return Array.isArray(value) ? value[0] : value;
}

function ConfirmSkeleton() {
  return (
    <div
      className="mt-8 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white p-8"
      aria-label="กำลังโหลดหน้ายืนยันอีเมล"
    >
      <div className="h-4 w-40 rounded bg-[#c6d9ec]/70" />
      <div className="mt-4 h-7 w-2/3 rounded bg-[#c6d9ec]/70" />
      <div className="mt-3 h-4 w-full rounded bg-[#c6d9ec]/70" />
      <div className="mt-2 h-4 w-4/5 rounded bg-[#c6d9ec]/70" />
      <div className="mt-6 h-12 w-full rounded-2xl bg-[#c6d9ec]/70" />
    </div>
  );
}

async function ConfirmContent({ searchParams }) {
  const params = await searchParams;
  const rawToken = firstParam(params, "token");
  const token =
    typeof rawToken === "string" && TOKEN_PATTERN.test(rawToken)
      ? rawToken
      : "";
  return <ConfirmEmailForm token={token} />;
}

export default function ConfirmEmailPage({ searchParams }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#e2ecf7] px-4 py-10 text-slate-900 sm:px-6 sm:py-16">
      <div className="hero-glow absolute inset-0" aria-hidden="true" />
      <div
        className="bg-grid absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_90%)]"
        aria-hidden="true"
      />
      <div className="relative mx-auto max-w-2xl">
        <ScrollToTop />
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg text-slate-950"
          aria-label="NEXT ETT กลับหน้าแคมเปญ"
        >
          <BrandLogo />
        </Link>

        <Suspense fallback={<ConfirmSkeleton />}>
          <ConfirmContent searchParams={searchParams} />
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
