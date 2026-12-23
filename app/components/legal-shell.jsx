import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";

export function LegalPageShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#e2ecf7] text-slate-900">
      <header className="border-b border-[#bfd5ea] bg-white/65">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg text-slate-950"
            aria-label="NEXT ETT กลับหน้าแคมเปญ"
          >
            <BrandLogo markHeight={24} wordmarkHeight={12} />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-full border border-[#b9d0e6] bg-white/70 px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-white"
          >
            กลับหน้าแคมเปญ
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <article className="rounded-3xl border border-[#c5d9ec] bg-white p-6 shadow-sm shadow-blue-900/5 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-800">
            เอกสารแคมเปญ
          </p>
          <h1 className="mt-2 text-balance text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{subtitle}</p>
          <div className="mt-8 space-y-8 text-sm leading-7 text-slate-700 sm:text-base">
            {children}
          </div>
        </article>

        <nav
          aria-label="ลิงก์เอกสาร"
          className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm font-medium text-slate-700"
        >
          <Link
            href="/privacy"
            className="inline-flex min-h-11 items-center underline decoration-slate-400 underline-offset-4 hover:text-blue-900"
          >
            ประกาศความเป็นส่วนตัว
          </Link>
          <Link
            href="/terms"
            className="inline-flex min-h-11 items-center underline decoration-slate-400 underline-offset-4 hover:text-blue-900"
          >
            เงื่อนไขและข้อกำหนด
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center underline decoration-slate-400 underline-offset-4 hover:text-blue-900"
          >
            กลับหน้าแคมเปญ
          </Link>
        </nav>
      </main>
    </div>
  );
}

export function LegalSection({ heading, children }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-slate-950">{heading}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}
