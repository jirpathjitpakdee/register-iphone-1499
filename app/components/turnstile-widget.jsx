"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TURNSTILE_SCRIPT_SELECTOR = 'script[data-turnstile-script="true"]';

export function TurnstileWidget({
  siteKey,
  action = "register",
  onTokenChange,
  ref,
}) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const [scriptVersion, setScriptVersion] = useState(0);
  const [renderVersion, setRenderVersion] = useState(0);
  const [scriptStatus, setScriptStatus] = useState(
    siteKey ? "loading" : "missing_key",
  );
  const [widgetStatus, setWidgetStatus] = useState("loading");

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  useEffect(() => {
    if (!siteKey) return;
    if (typeof window === "undefined") return;

    if (window.turnstile && typeof window.turnstile.render === "function") {
      queueMicrotask(() => setScriptStatus("ready"));
      return;
    }

    let cancelled = false;

    let script = document.querySelector(TURNSTILE_SCRIPT_SELECTOR);
    if (script?.getAttribute("data-turnstile-error") === "true") {
      script.remove();
      script = null;
    }
    if (!script) {
      script = document.createElement("script");
      script.src = TURNSTILE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.setAttribute("data-turnstile-script", "true");
      document.head.appendChild(script);
    }

    const handleLoad = () => {
      if (cancelled) return;
      script.removeAttribute("data-turnstile-error");
      if (window.turnstile && typeof window.turnstile.render === "function") {
        setScriptStatus("ready");
      } else {
        script.setAttribute("data-turnstile-error", "true");
        setScriptStatus("error");
      }
    };
    const handleError = () => {
      if (cancelled) return;
      script.setAttribute("data-turnstile-error", "true");
      setScriptStatus("error");
    };

    script.addEventListener("load", handleLoad);
    script.addEventListener("error", handleError);

    return () => {
      cancelled = true;
      script.removeEventListener("load", handleLoad);
      script.removeEventListener("error", handleError);
    };
  }, [siteKey, scriptVersion]);

  useEffect(() => {
    if (scriptStatus !== "ready" || !siteKey) return;
    const container = containerRef.current;
    const turnstile = window.turnstile;
    if (!container || !turnstile || typeof turnstile.render !== "function") {
      return;
    }

    onTokenChangeRef.current?.("");
    setWidgetStatus("ready");

    let widgetId = null;
    try {
      widgetId = turnstile.render(container, {
        sitekey: siteKey,
        action,
        theme: "light",
        language: "th",
        callback: (token) => {
          if (typeof token === "string" && token.trim()) {
            onTokenChangeRef.current?.(token);
            setWidgetStatus("verified");
          }
        },
        "expired-callback": () => {
          onTokenChangeRef.current?.("");
          setWidgetStatus("expired");
          const id = widgetIdRef.current;
          if (id !== null && typeof window.turnstile?.reset === "function") {
            try {
              window.turnstile.reset(id);
            } catch {
              setWidgetStatus("error");
            }
          }
        },
        "timeout-callback": () => {
          onTokenChangeRef.current?.("");
          setWidgetStatus("expired");
          const id = widgetIdRef.current;
          if (id !== null && typeof window.turnstile?.reset === "function") {
            try {
              window.turnstile.reset(id);
            } catch {
              setWidgetStatus("error");
            }
          }
        },
        "error-callback": () => {
          onTokenChangeRef.current?.("");
          setWidgetStatus("error");
        },
      });
    } catch {
      queueMicrotask(() => {
        onTokenChangeRef.current?.("");
        setWidgetStatus("error");
      });
      return;
    }
    widgetIdRef.current = widgetId;

    return () => {
      widgetIdRef.current = null;
      if (widgetId !== null && typeof window.turnstile?.remove === "function") {
        try {
          window.turnstile.remove(widgetId);
        } catch {
          // Ignore cleanup failures for an already-removed widget.
        }
      }
    };
  }, [scriptStatus, siteKey, action, renderVersion]);

  const reset = useCallback(() => {
    onTokenChangeRef.current?.("");
    const id = widgetIdRef.current;
    if (id === null || typeof window.turnstile?.reset !== "function") return;
    try {
      window.turnstile.reset(id);
      setWidgetStatus("loading");
    } catch {
      setWidgetStatus("error");
    }
  }, []);

  useImperativeHandle(ref, () => ({ reset }), [reset]);

  const handleRetry = useCallback(() => {
    onTokenChangeRef.current?.("");
    if (scriptStatus === "error") {
      document.querySelector(TURNSTILE_SCRIPT_SELECTOR)?.remove();
      setWidgetStatus("loading");
      setScriptStatus("loading");
      setScriptVersion((version) => version + 1);
      return;
    }
    if (widgetStatus === "error") {
      setWidgetStatus("loading");
      setRenderVersion((version) => version + 1);
    }
  }, [scriptStatus, widgetStatus]);

  let statusMessage;
  if (!siteKey) {
    statusMessage =
      "ระบบยืนยันความปลอดภัยยังไม่พร้อมใช้งาน กรุณาลองใหม่ภายหลัง";
  } else if (scriptStatus === "error") {
    statusMessage =
      "โหลดระบบยืนยันความปลอดภัยไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองใหม่อีกครั้ง";
  } else if (scriptStatus === "loading" || widgetStatus === "loading") {
    statusMessage = "กำลังโหลดระบบยืนยันความปลอดภัย...";
  } else if (widgetStatus === "verified") {
    statusMessage = "ยืนยันความปลอดภัยแล้ว";
  } else if (widgetStatus === "expired") {
    statusMessage = "การยืนยันความปลอดภัยหมดอายุ กรุณายืนยันอีกครั้ง";
  } else if (widgetStatus === "error") {
    statusMessage = "ไม่สามารถยืนยันความปลอดภัยได้ กรุณาลองใหม่อีกครั้ง";
  } else {
    statusMessage = "กรุณายืนยันว่าท่านไม่ใช่ระบบอัตโนมัติก่อนส่งข้อมูล";
  }

  const isError =
    !siteKey || scriptStatus === "error" || widgetStatus === "error";
  const canRetry =
    Boolean(siteKey) && (scriptStatus === "error" || widgetStatus === "error");

  return (
    <div className="w-full">
      {siteKey ? (
        <div
          ref={containerRef}
          role="group"
          aria-label="การยืนยันความปลอดภัย Cloudflare Turnstile"
          className={`mt-3 w-full max-w-full overflow-hidden ${
            scriptStatus === "error" ? "hidden" : "min-h-[65px]"
          }`}
        />
      ) : null}

      <p
        role={isError ? "alert" : "status"}
        aria-live="polite"
        id="turnstile-status"
        className={`mt-3 text-sm leading-6 ${
          isError
            ? "font-medium text-rose-700"
            : widgetStatus === "verified"
              ? "font-medium text-emerald-800"
              : "text-slate-600"
        }`}
      >
        {statusMessage}
      </p>

      {canRetry ? (
        <button
          type="button"
          onClick={handleRetry}
          className="mt-3 inline-flex items-center justify-center min-h-11 rounded-full border border-[#b9d0e6] bg-white px-4 py-2 text-xs font-semibold text-slate-900 transition hover:bg-[#e2ecf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
        >
          {scriptStatus === "error" ? "ลองโหลดอีกครั้ง" : "ลองยืนยันอีกครั้ง"}
        </button>
      ) : null}
    </div>
  );
}
