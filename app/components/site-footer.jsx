import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { CAMPAIGN } from "@/lib/catalog";
import { IconClock } from "./icons";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#bfd5ea] bg-[#d7e6f6] text-slate-700">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1.3fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <BrandLogo />
          </div>
          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-600">
            ศูนย์ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ iPhone 18 Pro Max พร้อมแพ็กเกจจริงใจ
            ข้อมูลของท่านจะถูกใช้เพื่อให้เจ้าหน้าที่ติดต่อกลับ ตรวจสอบคุณสมบัติ และให้ข้อมูลข้อเสนอนี้ ตามประกาศความเป็นส่วนตัว
          </p>
          <p className="mt-4 text-xs leading-6 text-slate-600">
            การลงทะเบียนไม่ใช่การอนุมัติ การจองเครื่อง
            การทำสัญญา หรือการรับเครื่องทันที
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-950">ติดต่อแคมเปญ</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <IconClock className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
              <span>{CAMPAIGN.contactHours}</span>
            </li>
            <li>
              <span className="text-slate-600">Call Center:</span>{" "}
              <a
                className="rounded font-medium text-blue-800 underline decoration-blue-700/30 underline-offset-4 hover:text-blue-950"
                href={`tel:${CAMPAIGN.callCenterTel}`}
              >
                {CAMPAIGN.callCenter}
              </a>
            </li>
            <li>
              <span className="text-slate-600">อีเมลติดต่อ:</span>{" "}
              <a
                className="rounded font-medium text-blue-800 underline decoration-blue-700/30 underline-offset-4 hover:text-blue-950"
                href={`mailto:${CAMPAIGN.contactEmail}`}
              >
                {CAMPAIGN.contactEmail}
              </a>
            </li>
            <li>
              <span className="text-slate-600">ผู้จัดแคมเปญ:</span>{" "}
              {CAMPAIGN.organizer}{" "}
              <a
                className="rounded font-medium text-blue-800 underline decoration-blue-700/30 underline-offset-4 hover:text-blue-950"
                href={"https://www.nextett.com/"}
              >
                www.nextett.com
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-950">
            ข้อมูลและเงื่อนไข
          </h2>
          <ul className="mt-2 text-sm text-slate-700">
            <li>
              <Link className="inline-flex min-h-11 items-center transition hover:text-blue-900" href="/#offers">
                ข้อเสนอในแคมเปญ
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex min-h-11 items-center transition hover:text-blue-900"
                href="/#how-it-works"
              >
                ขั้นตอนการจองสิทธิ์
              </Link>
            </li>
            <li>
              <Link className="inline-flex min-h-11 items-center transition hover:text-blue-900" href="/#faq">
                คำถามที่พบบ่อย
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex min-h-11 items-center transition hover:text-blue-900"
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
              >
                เงื่อนไขและข้อกำหนดฉบับเต็ม
              </Link>
            </li>
            <li>
              <Link
                className="inline-flex min-h-11 items-center transition hover:text-blue-900"
                href="/privacy"
                target="_blank"
                rel="noopener noreferrer"
              >
                ประกาศความเป็นส่วนตัว
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#b9d0e6]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © 2569 {CAMPAIGN.organizer} · ข้อเสนอและเงื่อนไขอาจมีการเปลี่ยนแปลง
          </p>
        </div>
      </div>
    </footer>
  );
}
