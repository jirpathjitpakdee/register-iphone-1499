import { Suspense } from "react";
import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { logoutAction } from "@/app/actions/admin";
import { ScrollToTop } from "@/app/components/scroll-to-top";
import { getAdminUrlBuilders } from "@/lib/admin-urls";
import { requireStaff } from "@/lib/auth";

export const metadata = {
  title: {
    default: "จัดการรายการลงทะเบียน",
    template: "%s | หลังบ้าน NEXT ETT",
  },
  robots: { index: false, follow: false },
};

export const instant = false;

export default function AdminProtectedLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#e2ecf7] text-slate-900">
      <Suspense fallback={<AdminShellFallback />}>
        <AdminGate>{children}</AdminGate>
      </Suspense>
    </div>
  );
}

function AdminShellFallback() {
  return (
    <div aria-label="กำลังตรวจสอบสิทธิ์การใช้งาน" role="status">
      <div className="h-16 border-b border-[#bfd5ea] bg-white/80" />
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
        <div className="h-7 w-56 animate-pulse rounded bg-[#c3d7ea]" />
        <p className="mt-4 text-sm text-slate-600">
          กำลังตรวจสอบสิทธิ์การเข้าใช้งาน...
        </p>
      </div>
    </div>
  );
}

async function AdminGate({ children }) {
  const staff = await requireStaff();
  const { adminHref } = await getAdminUrlBuilders();
  const roleLabel = staff.role === "ADMIN" ? "ผู้ดูแลระบบ" : "เจ้าหน้าที่";
  const navLinks = [
    { href: adminHref("/admin"), label: "รายการลงทะเบียน" },
    { href: adminHref("/admin/visits"), label: "สถิติการเข้าชม" },
  ];

  return (
    <>
      <ScrollToTop />
      <header className="border-b border-[#bfd5ea] bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href={adminHref("/admin")}
              className="flex items-center gap-2.5 rounded-lg text-slate-950"
            >
              <BrandLogo
                markHeight={24}
                wordmarkHeight={12}
                caption="หลังบ้าน"
                captionClassName="mt-1 text-[10px] font-medium text-slate-600"
                labelled={false}
              />
            </Link>
            <span className="hidden rounded-full bg-[#e2ecf7] px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-[#b9d0e6] sm:inline">
              สำหรับเจ้าหน้าที่
            </span>
          </div>

          <nav
            aria-label="เมนูหลังบ้าน"
            className="order-3 flex w-full gap-2 sm:order-none sm:w-auto"
          >
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#e2ecf7] hover:text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="text-right text-xs leading-5">
              <p className="font-semibold text-slate-800">{staff.name}</p>
              <p className="text-slate-600">
                {roleLabel} · {staff.username}
              </p>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-xl border border-[#b9d0e6] bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-[#f4f9fe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
              >
                ออกจากระบบ
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        {children}
      </main>
    </>
  );
}
