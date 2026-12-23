"use client";

import { useState } from "react";
import { IconCheck, IconCopy } from "@/app/components/icons";

export function CopyReferenceButton({ value }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-xl border border-[#b9d0e6] bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-[#f4f9fe]"
      aria-label={`คัดลอกเลขอ้างอิง ${value}`}
    >
      {copied ? (
        <>
          <IconCheck className="h-4 w-4 text-emerald-700" />
          คัดลอกแล้ว
        </>
      ) : (
        <>
          <IconCopy className="h-4 w-4" />
          คัดลอก
        </>
      )}
      <span aria-live="polite" className="sr-only">
        {copied ? "คัดลอกเลขอ้างอิงแล้ว" : ""}
      </span>
    </button>
  );
}
