"use client";

import { useState } from "react";
import Link from "next/link";
import { BrandLogo } from "@/app/components/brand-logo";
import { usePathname } from "next/navigation";
import { buildRegisterEntryHref } from "@/lib/visit-tracking";
import { IconArrowRight, IconClose, IconMenu } from "./icons";

const NAV_LINKS = [
  { key: "offers", label: "ข้อเสนอ" },
  { key: "choose-device", label: "เลือกรุ่น" },
  { key: "how-it-works", label: "ขั้นตอนการจองสิทธิ์" },
  { key: "faq", label: "คำถามที่พบบ่อย" },
];

function getNavHref(key, isRegisterPage) {
  if (key === "choose-device") {
    return isRegisterPage
      ? "#choose-device"
      : buildRegisterEntryHref("header_choose_device", "#choose-device");
  }
  return isRegisterPage ? `/#${key}` : `#${key}`;
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isRegisterPage = pathname === "/register";
  const registerHref = isRegisterPage
    ? "#register"
    : buildRegisterEntryHref("header_register");

  return (
    <header className="sticky top-0 z-50 border-b border-[#bfd5ea] bg-[#e2ecf7]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-lg text-slate-950"
          aria-label="NEXT ETT แคมเปญลงทะเบียนจองสิทธิ์ iPhone 18 Pro Max กลับหน้าแรก"
        >
          <BrandLogo caption="iPhone 18 Pro Max" />
        </Link>

        <nav
          aria-label="เมนูหลัก"
          className="hidden items-center gap-7 text-sm font-medium text-slate-700 lg:flex"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.key}
              href={getNavHref(link.key, isRegisterPage)}
              className="rounded-md px-1 py-2 transition-colors hover:text-blue-800 focus-visible:outline-blue-700"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href={registerHref}
            className="hidden items-center gap-1.5 rounded-full bg-[#0f2e52] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-900/15 transition hover:bg-[#17406e] sm:inline-flex"
          >
            ลงทะเบียนจองสิทธิ์
            <IconArrowRight className="h-4 w-4" />
          </Link>
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#b9d0e6] bg-white/60 text-slate-800 transition hover:bg-white lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "ปิดเมนู" : "เปิดเมนู"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <IconClose className="h-5 w-5" />
            ) : (
              <IconMenu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {open ? (
        <nav
          id="mobile-nav"
          aria-label="เมนูมือถือ"
          className="border-t border-[#bfd5ea] bg-[#e2ecf7] px-4 pb-5 pt-2 lg:hidden"
        >
          <ul className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <li key={link.key}>
                <Link
                  href={getNavHref(link.key, isRegisterPage)}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-2 py-3.5 text-base font-medium text-slate-800 transition hover:bg-white/70 hover:text-blue-900"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={registerHref}
            onClick={() => setOpen(false)}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#0f2e52] px-5 py-3 text-base font-semibold text-white transition hover:bg-[#17406e]"
          >
            ลงทะเบียนจองสิทธิ์
            <IconArrowRight className="h-4 w-4" />
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
