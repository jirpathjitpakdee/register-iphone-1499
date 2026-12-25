"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { buildRegisterEntryHref } from "@/lib/visit-tracking";
import { IconArrowRight } from "./icons";

/**
 * Sticky mobile CTA on the landing page. It appears only after the hero has
 * been scrolled past and hides while a registration form (`#register`) is on
 * screen so it never covers it.
 */
export function MobileRegisterBar() {
  const [visible, setVisible] = useState(false);
  const [focusOutside, setFocusOutside] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    if (!hero) return;
    const register = document.getElementById("register");

    const state = { heroVisible: true, registerVisible: false };

    const update = () => {
      setVisible(!state.heroVisible && !state.registerVisible);
    };

    const heroObserver = new IntersectionObserver(
      ([entry]) => {
        state.heroVisible = entry?.isIntersecting ?? false;
        update();
      },
      { threshold: 0.05 },
    );
    const registerObserver = register
      ? new IntersectionObserver(
          ([entry]) => {
            state.registerVisible = entry?.isIntersecting ?? false;
            update();
          },
          { threshold: 0.04 },
        )
      : null;

    heroObserver.observe(hero);
    registerObserver?.observe(register);

    return () => {
      heroObserver.disconnect();
      registerObserver?.disconnect();
    };
  }, []);

  // Hide the bar while keyboard focus is on a control elsewhere on the page,
  // so the fixed bar never covers the focused control.
  useEffect(() => {
    const onFocusIn = (event) => {
      const target = event.target;
      if (!(target instanceof Element) || target.closest("[data-register-bar]")) {
        setFocusOutside(false);
        return;
      }
      let keyboard = false;
      try {
        keyboard = target.matches(":focus-visible");
      } catch {
        keyboard = false;
      }
      setFocusOutside(keyboard);
    };
    const onFocusOut = (event) => {
      if (!event.relatedTarget) setFocusOutside(false);
    };
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  if (!visible || focusOutside) return null;

  return (
    <div data-register-bar className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#bfd5ea] bg-white/95 p-2.5 pl-4 shadow-2xl shadow-blue-900/15 backdrop-blur-xl">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-600">
            ข้อเสนอ
          </p>
          <p className="text-sm font-semibold leading-5 text-slate-900">
            <span className="block">ดาวน์ 0 บาท</span>
            <span className="block">ผ่อนได้ 6/12/24 เดือน</span>
          </p>
        </div>
        <Link
          href={buildRegisterEntryHref("mobile_sticky")}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0f2e52] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-900/15 transition hover:bg-[#17406e]"
        >
          ลงทะเบียน
          <IconArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
