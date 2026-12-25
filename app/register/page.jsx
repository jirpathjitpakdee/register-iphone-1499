import { Suspense } from "react";
import { io } from "next/cache";
import { RegistrationExperience } from "../components/registration-experience";
import { RegisterVisitTracker } from "../components/register-visit-tracker";
import { CampaignPoster } from "../components/campaign-poster";
import { SiteFooter } from "../components/site-footer";
import { SiteHeader } from "../components/site-header";
import { CAMPAIGN_MEDIA } from "@/lib/campaign-media";
import { resolveVisitEntryPoint } from "@/lib/visit-tracking";
import { OG_IMAGES, SITE_NAME } from "@/lib/site";

export const metadata = {
  title: "ลงทะเบียนจองสิทธิ์ iPhone 18 Pro Max",
  description:
    "เลือกความจุ 256GB หรือ 512GB ของ iPhone 18 Pro Max พร้อมแพ็กเกจจริงใจและระยะเวลาผ่อน 6 / 12 / 24 เดือน แล้วลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ เจ้าหน้าที่จะติดต่อกลับเพื่อตรวจสอบคุณสมบัติและแจ้งเงื่อนไข",
  alternates: { canonical: "/register" },
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: SITE_NAME,
    images: OG_IMAGES,
    url: "/register",
    title: "ลงทะเบียนจองสิทธิ์ iPhone 18 Pro Max",
    description:
      "เลือกความจุ 256GB หรือ 512GB ของ iPhone 18 Pro Max พร้อมแพ็กเกจจริงใจและระยะเวลาผ่อน 6 / 12 / 24 เดือน แล้วลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ เจ้าหน้าที่จะติดต่อกลับเพื่อตรวจสอบคุณสมบัติและแจ้งเงื่อนไข",
  },
};

function firstParam(params, key) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function ExperienceFallback() {
  return (
    <div
      className="border-t border-[#c3d7ea] bg-[#e2ecf7] py-20 sm:py-24"
      role="status"
      aria-label="กำลังโหลดตัวเลือกรุ่นและแบบฟอร์มลงทะเบียน"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="h-8 w-64 animate-pulse rounded bg-[#c3d7ea]/80" />
        <div className="mt-4 h-4 w-full max-w-lg animate-pulse rounded bg-[#c3d7ea]/50" />
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white/60" />
          <div className="h-44 animate-pulse rounded-3xl border border-[#c6d9ec] bg-white/60" />
        </div>
      </div>
    </div>
  );
}

async function RegistrationExperienceLoader({ searchParams }) {
  const params = await searchParams;
  // `io()` keeps the per-request idempotency key out of prerendering.
  await io();
  const rawSource =
    firstParam(params, "source") ?? firstParam(params, "utm_source");
  const rawCampaignCode =
    firstParam(params, "campaign") ?? firstParam(params, "utm_campaign");
  const entryPoint = resolveVisitEntryPoint(firstParam(params, "entry"), {
    attributed: Boolean(rawSource || rawCampaignCode),
  });
  const turnstileSiteKey =
    typeof process.env.TURNSTILE_SITE_KEY === "string"
      ? process.env.TURNSTILE_SITE_KEY.trim()
      : "";

  return (
    <>
      <RegisterVisitTracker
        entryPoint={entryPoint}
        source={rawSource}
        campaignCode={rawCampaignCode}
      />
      <RegistrationExperience
        submissionKey={crypto.randomUUID()}
        initialModelId={firstParam(params, "model")}
        initialPackageCode={firstParam(params, "package")}
        initialInstallmentMonths={
          firstParam(params, "months") ??
          firstParam(params, "installmentMonths")
        }
        initialSource={rawSource}
        initialCampaignCode={rawCampaignCode}
        turnstileSiteKey={turnstileSiteKey}
      />
    </>
  );
}

export default function RegisterPage({ searchParams }) {
  return (
    <div className="min-h-screen bg-[#e2ecf7] pb-20 text-slate-900 md:pb-0">
      <a
        href="#choose-device"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-slate-950"
      >
        ข้ามไปเลือกเครื่องและลงทะเบียน
      </a>
      <SiteHeader />

      <main>
        <div className="mx-auto hidden w-full max-w-6xl px-4 pt-6 sm:px-6 lg:block">
          <CampaignPoster
            media={CAMPAIGN_MEDIA.wide.registerBanner}
            href="#choose-device"
            sizes="1120px"
            rounded=""
            frameClassName="overflow-hidden rounded-[2rem] border border-[#c6d9ec] bg-[#0f2e52] shadow-xl shadow-blue-900/15"
          />
        </div>
        <Suspense fallback={<ExperienceFallback />}>
          <RegistrationExperienceLoader searchParams={searchParams} />
        </Suspense>
      </main>

      <SiteFooter />
    </div>
  );
}
