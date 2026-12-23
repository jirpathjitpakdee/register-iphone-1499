import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { IconLock, IconShield } from "@/app/components/icons";
import { getAdminUrlBuilders } from "@/lib/admin-urls";
import { CAMPAIGN } from "@/lib/catalog";
import { LoginForm } from "./login-form";

export const instant = false;

export const metadata = {
  title: "เข้าสู่ระบบเจ้าหน้าที่",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  const { publicSiteHref } = await getAdminUrlBuilders();
  const campaignHref = publicSiteHref("/");
  const privacyHref = publicSiteHref("/privacy");

  return (
    <div className="grid min-h-screen bg-[#e2ecf7] text-slate-900 lg:grid-cols-[1.05fr_0.95fr]">
      <section className="hero-glow relative hidden overflow-hidden border-r border-[#bfd5ea] p-12 text-slate-900 lg:flex lg:flex-col lg:justify-between">
        <Link
          href={campaignHref}
          className="relative flex items-center gap-2.5 self-start text-slate-950"
          aria-label="NEXT ETT กลับหน้าแคมเปญ"
        >
          <BrandLogo />
        </Link>

        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-800">
            Back office · Staff only
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-tight tracking-tight text-slate-950">
            ค้นหาและติดตามรายการลงทะเบียนอย่างเป็นระบบ
          </h1>
          <p className="mt-4 text-base leading-8 text-slate-700">
            ค้นหาด้วยเลขอ้างอิง ชื่อ หรือเบอร์โทร กรองตามสถานะและช่วงเวลา
            ดูรายละเอียดรายการ และบันทึกประวัติการเปลี่ยนสถานะโดยเจ้าหน้าที่
          </p>
          <ul className="mt-8 space-y-3 text-sm text-slate-700">
            <li className="flex items-center gap-3">
              <IconShield className="h-4 w-4 text-emerald-700" />
              ต้องยืนยันตัวตนก่อนเข้าถึงทุกหน้าการจัดการ
            </li>
            <li className="flex items-center gap-3">
              <IconLock className="h-4 w-4 text-amber-800" />
              รายการทั่วไปแสดงเบอร์โทรแบบปิดบังบางส่วน
            </li>
          </ul>
        </div>

        <p className="relative text-xs leading-6 text-slate-600">
          ระบบหลังบ้านสำหรับเจ้าหน้าที่ {CAMPAIGN.organizer} · ห้ามเปิดเผยข้อมูลลูกค้าแก่บุคคลภายนอก
        </p>
      </section>

      <section className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-6 lg:hidden">
            <Link
              href={campaignHref}
              className="inline-flex items-center gap-2.5 text-slate-950"
              aria-label="NEXT ETT กลับหน้าแคมเปญ"
            >
              <BrandLogo />
            </Link>
          </div>

          <div className="rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-xl shadow-blue-900/10 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-800">
              สำหรับเจ้าหน้าที่เท่านั้น
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">
              เข้าสู่ระบบหลังบ้าน
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              ใช้บัญชีเจ้าหน้าที่ที่ได้รับมอบหมายเพื่อจัดการรายการลงทะเบียน
              หากยังไม่มีบัญชี กรุณาติดต่อผู้ดูแลระบบ
            </p>
            <LoginForm />
          </div>

          <div className="mt-6 flex items-center justify-between text-sm">
            <Link
              href={campaignHref}
              className="font-medium text-slate-700 underline decoration-slate-400 underline-offset-4 hover:text-blue-900"
            >
              ← กลับหน้าแคมเปญ
            </Link>
            <Link
              href={privacyHref}
              className="text-slate-600 underline decoration-slate-400 underline-offset-4 hover:text-blue-900"
            >
              ประกาศความเป็นส่วนตัว
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
