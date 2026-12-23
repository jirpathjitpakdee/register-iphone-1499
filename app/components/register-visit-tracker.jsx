"use client";

import { useEffect, useRef } from "react";

function createVisitId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto?.getRandomValues === "function") {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let index = 0; index < bytes.length; index += 1) {
      bytes[index] = Math.floor(Math.random() * 256);
    }
  }

  const hex = Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `${Date.now().toString(36)}_${hex}`;
}

export function RegisterVisitTracker({ entryPoint, source, campaignCode }) {
  const sentRef = useRef(false);

  useEffect(() => {
    if (sentRef.current) return;
    sentRef.current = true;

    const payload = {
      visitId: createVisitId(),
      entryPoint,
      ...(source ? { source } : {}),
      ...(campaignCode ? { campaignCode } : {}),
    };

    fetch("/api/register-visits", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
      credentials: "same-origin",
      cache: "no-store",
      keepalive: true,
    }).catch(() => {
      // Analytics is best-effort only.
    });
  }, [campaignCode, entryPoint, source]);

  return null;
}
