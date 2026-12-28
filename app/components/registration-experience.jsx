"use client";

import { useState } from "react";
import Image from "next/image";
import { CAMPAIGN_MEDIA } from "@/lib/campaign-media";
import {
  BRANDS,
  CAMPAIGN,
  getBrand,
  getInstallmentOption,
  getInstallmentOptions,
} from "@/lib/catalog";
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconPhone,
  IconShield,
} from "./icons";
import { CampaignPoster } from "./campaign-poster";
import { RegistrationForm } from "./registration-form";

function isBrandId(value) {
  return BRANDS.some((brand) => brand.id === value);
}

function parseInstallmentMonths(value) {
  if (typeof value === "number") {
    return Number.isInteger(value) ? value : null;
  }
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const months = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(months) ? months : null;
}

function resolveInitialSelection(modelParam, packageParam, monthsParam) {
  if (modelParam) {
    for (const brand of BRANDS) {
      if (!brand.available) continue;
      const model = brand.models.find((item) => item.id === modelParam);
      if (!model) continue;
      const pkg =
        model.packages.find((item) => item.code === packageParam) ??
        model.packages[0];
      if (!pkg) continue;
      const requestedMonths = parseInstallmentMonths(monthsParam);
      const option =
        requestedMonths === null
          ? undefined
          : getInstallmentOption(model, requestedMonths);
      return {
        brandId: brand.id,
        modelId: model.id,
        packageCode: pkg.code,
        installmentMonths: option?.months ?? null,
      };
    }
  }
  return {
    brandId: "",
    modelId: "",
    packageCode: "",
    installmentMonths: null,
  };
}

export function RegistrationExperience({
  submissionKey,
  initialModelId,
  initialPackageCode,
  initialInstallmentMonths,
  initialSource,
  initialCampaignCode,
  turnstileSiteKey,
}) {
  const [initialSelection] = useState(() =>
    resolveInitialSelection(
      initialModelId,
      initialPackageCode,
      initialInstallmentMonths,
    ),
  );
  const [brandId, setBrandId] = useState(initialSelection.brandId);
  const [modelId, setModelId] = useState(initialSelection.modelId);
  const [packageCode, setPackageCode] = useState(initialSelection.packageCode);
  const [installmentMonths, setInstallmentMonths] = useState(
    initialSelection.installmentMonths,
  );
  const [tracking] = useState(() => ({
    source: initialSource?.trim().slice(0, 64) || "direct",
    campaignCode: initialCampaignCode?.trim().slice(0, 64) || CAMPAIGN.code,
  }));

  const selectedBrand = getBrand(brandId);
  const selectedModel =
    selectedBrand?.available === true
      ? selectedBrand.models.find((item) => item.id === modelId)
      : undefined;
  const selectedPackage =
    selectedModel?.packages.find((item) => item.code === packageCode) ??
    selectedModel?.packages[0];
  const selectedInstallment = selectedModel
    ? getInstallmentOption(selectedModel, installmentMonths)
    : undefined;

  const selection =
    selectedModel && selectedPackage
      ? {
          brandId,
          model: selectedModel,
          pkg: selectedPackage,
          installmentMonths: selectedInstallment?.months ?? null,
          installment: selectedInstallment ?? null,
        }
      : null;
  const selectedMonthlyPrice = selection?.installment?.monthlyPrice ?? null;
  const offerInterestRate = selection
    ? (selection.installment?.interestRate ??
      getInstallmentOptions(selection.model)[0]?.interestRate ??
      null)
    : null;

  function handleSelectBrand(nextBrand) {
    if (!isBrandId(nextBrand.id)) return;
    // Each capacity has exactly one model, so choosing it selects that model.
    const onlyModel = nextBrand.models[0];
    if (nextBrand.id !== brandId || onlyModel?.id !== modelId) {
      setInstallmentMonths(null);
    }
    setBrandId(nextBrand.id);
    setModelId(onlyModel?.id ?? "");
    setPackageCode(onlyModel?.packages[0]?.code ?? "");
  }

  return (
    <>
      <section
        id="choose-device"
        className="relative scroll-mt-20 border-t border-[#c9dbee] bg-[#e2ecf7] py-20 sm:py-24"
      >
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-800">
                ขั้นตอนที่ 1–2
              </p>
              <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                <span className="block">เลือกความจุ</span>{" "}
                <span className="block whitespace-nowrap">iPhone 18 Pro Max</span>
              </h1>
              <p className="mt-4 text-base leading-7 text-slate-700">
                เราจะแสดงเฉพาะข้อเสนอที่เปิดลงทะเบียนจริงในแคมเปญนี้
                เงื่อนไขสำคัญแสดงให้อ่านก่อนส่งข้อมูล และเจ้าหน้าที่จะแจ้งค่างวดหลังผ่านการอนุมัติ ก่อนทำสัญญา
              </p>
            </div>
            <div className="hidden lg:block">
              <CampaignPoster
                media={CAMPAIGN_MEDIA.posters.glacier}
                sizes="320px"
                href="#register"
              />
            </div>
          </div>

          <div
            role="group"
            aria-label="เลือกความจุ 256GB หรือ 512GB"
            className="mt-10 grid gap-4 md:grid-cols-2"
          >
            {BRANDS.map((brand) => {
              const active = brandId === brand.id;
              return (
                <button
                  key={brand.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectBrand(brand)}
                  className={`group relative overflow-hidden rounded-3xl border p-5 text-left transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 sm:p-6 ${
                    active
                      ? "border-blue-500 bg-white shadow-xl shadow-blue-900/10 ring-1 ring-blue-500/20"
                      : "border-[#c6d9ec] bg-white/70 hover:border-blue-300 hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-sm leading-5 font-semibold ${
                          brand.available
                            ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20"
                            : "bg-slate-100 text-slate-600 ring-1 ring-slate-300"
                        }`}
                      >
                        {brand.available
                          ? "เปิดลงทะเบียน"
                          : "ยังไม่เปิดรับลงทะเบียน"}
                      </span>
                      <h2 className="mt-3 text-2xl font-bold text-slate-950">
                        {brand.displayName}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {brand.tagline}
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      className={`mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full border transition ${
                        active
                          ? "border-blue-600 bg-blue-700 text-white"
                          : "border-slate-300 text-transparent"
                      }`}
                    >
                      <IconCheck className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="mt-5 flex items-center gap-4">
                    {/* {brand.image ? (
                      <Image
                        src={brand.image}
                        alt=""
                        width={72}
                        height={72}
                        sizes="72px"
                        className="h-16 w-16 rounded-2xl object-cover ring-1 ring-blue-900/10"
                      />
                    ) : (
                      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-slate-200 to-slate-300 text-xl font-bold text-slate-600 ring-1 ring-slate-300">
                        S
                      </div>
                    )} */}
                    <div className="text-sm text-slate-700">
                      {brand.available ? (
                        <span>
                          {brand.models.map((model) => model.model).join(" · ")}
                        </span>
                      ) : (
                        <span>{brand.upcomingNote}</span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {!selectedBrand ? (
            <div className="mt-8 rounded-3xl border border-dashed border-[#b9d0e6] bg-white/50 p-6 text-center text-sm leading-6 text-slate-600 sm:p-8">
              เลือกความจุ 256GB หรือ 512GB ด้านบน
              เพื่อดูข้อเสนอ iPhone 18 Pro Max ที่เปิดลงทะเบียน
            </div>
          ) : selectedBrand.available ? (
            <div className="mt-10">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
                    2. ข้อเสนอ iPhone 18 Pro Max {selectedBrand.displayName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    ตรวจสอบแพ็กเกจและเงื่อนไขของข้อเสนอด้านล่าง
                  </p>
                </div>
                <p className="text-xs text-slate-600">
                  เจ้าหน้าที่จะยืนยันสีตามสต็อกจริง
                </p>
              </div>

              <div
                role="group"
                aria-label={`ข้อเสนอ iPhone 18 Pro Max ${selectedBrand.displayName}`}
                className="mt-5 mx-auto grid max-w-md gap-5 md:max-w-4xl"
              >
                {selectedBrand.models.map((model) => {
                  const active = modelId === model.id;
                  return (
                    <div
                      key={model.id}
                      className={`group flex flex-col overflow-hidden rounded-3xl border text-left md:flex-row ${
                        active
                          ? "border-blue-500 bg-white shadow-2xl shadow-blue-900/15 ring-1 ring-blue-500/20"
                          : "border-[#c6d9ec] bg-white"
                      }`}
                    >
                      <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-slate-900 md:w-2/5">
                        <a
                          href="#register"
                          aria-label="เริ่มลงทะเบียน iPhone 18 Pro Max"
                          className="block h-full w-full focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-blue-700"
                        >
                          <Image
                            src={model.image}
                            alt={model.imageAlt}
                            width={1080}
                            height={1080}
                            sizes="(max-width: 768px) 100vw, 50vw"
                            className="h-full w-full object-cover"
                          />
                        </a>
                        <span className="absolute left-4 top-4 rounded-full bg-slate-950/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur">
                          {model.badge}
                        </span>
                        <span
                          aria-hidden="true"
                          className={`absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border shadow-lg transition ${
                            active
                              ? "border-blue-600 bg-blue-700 text-white"
                              : "border-white/50 bg-slate-950/60 text-transparent"
                          }`}
                        >
                          <IconCheck className="h-5 w-5" />
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-center p-5 sm:p-6">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                          <h3 className="text-2xl font-bold text-slate-950">
                            {model.model}
                          </h3>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-slate-600">
                          {model.summary}
                        </p>

                        <ul className="mt-4 flex flex-wrap gap-2">
                          {model.highlights.map((highlight) => (
                            <li
                              key={highlight}
                              className="rounded-full border border-[#c6d9ec] bg-[#e2ecf7] px-3 py-1 text-xs font-medium text-slate-700"
                            >
                              {highlight}
                            </li>
                          ))}
                        </ul>

                        <div className="mt-5 flex items-center justify-between border-t border-[#d5e3f1] pt-4">
                          <span className="text-xs text-slate-600">
                            ดาวน์ {model.downPayment} บาท · ผ่อนได้{" "}
                            {getInstallmentOptions(model)
                              .map((option) => option.months)
                              .join(" / ")}{" "}
                            เดือน
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                              active ? "text-blue-800" : "text-slate-950"
                            }`}
                          >
                            {active ? "เลือกแล้ว" : ""}
                            {active ? (
                              <IconCheck className="h-4 w-4" />
                            ) : (
                              <IconArrowRight className="h-4 w-4" />
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {selection ? (
                <div className="mt-6 rounded-3xl border border-blue-300/70 bg-white p-5 shadow-lg shadow-blue-900/10 sm:p-7">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-800">
                        รายละเอียดข้อเสนอที่เลือก
                      </p>
                      <h2 className="mt-1 text-xl font-bold text-slate-950">
                        {selection.model.model}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {selection.installment
                          ? `รหัสข้อเสนอ ${selection.installment.offerCode} · ${selection.pkg.name}`
                          : `${selection.pkg.name} · เลือกระยะเวลาผ่อนเพื่อแสดงรหัสข้อเสนอ`}
                      </p>
                    </div>
                    {selection.installment ? (
                      <a
                        href="#register"
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#0f2e52] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#17406e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f2e52]"
                      >
                        ไปที่แบบฟอร์มลงทะเบียน
                        <IconArrowRight className="h-4 w-4" />
                      </a>
                    ) : (
                      <a
                        href="#installment-months"
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-5 py-3 text-sm font-semibold text-amber-950 transition hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700"
                      >
                        เลือกระยะเวลาผ่อนก่อน
                      </a>
                    )}
                  </div>

                  <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-[#c6d9ec] bg-[#f4f9fe] p-4">
                      <dt className="text-xs text-slate-600">เงินดาวน์</dt>
                      <dd className="mt-1 text-lg font-bold text-slate-950">
                        {selection.model.downPayment} บาท*
                      </dd>
                    </div>
                    <div className="rounded-2xl border border-[#c6d9ec] bg-[#f4f9fe] p-4">
                      <dt className="text-xs text-slate-600">ระยะเวลาผ่อน</dt>
                      <dd
                        className={`mt-1 text-lg font-bold ${
                          selection.installmentMonths
                            ? "text-slate-950"
                            : "text-amber-800"
                        }`}
                      >
                        {selection.installmentMonths
                          ? `${selection.installmentMonths} เดือน*`
                          : "ยังไม่เลือก"}
                      </dd>
                    </div>
                    <div className="rounded-2xl border border-[#c6d9ec] bg-[#f4f9fe] p-4">
                      <dt className="text-xs text-slate-600">ดอกเบี้ย</dt>
                      <dd className="mt-1 text-lg font-bold text-slate-950">
                        {offerInterestRate !== null
                          ? `${offerInterestRate}%*`
                          : "ไม่ระบุ"}
                      </dd>
                    </div>
                    <div className="rounded-2xl border border-[#c6d9ec] bg-[#f4f9fe] p-4">
                      <dt className="text-xs text-slate-600">ค่างวด</dt>
                      <dd className="mt-1 text-sm font-semibold leading-6 text-slate-950">
                        {selectedMonthlyPrice !== null
                          ? `${selectedMonthlyPrice.toLocaleString("th-TH")} บาท/เดือน*`
                          : "แจ้งค่างวดหลังอนุมัติ"}
                      </dd>
                    </div>
                  </dl>

                  <fieldset className="mt-5">
                    <legend className="text-sm font-semibold text-slate-950">
                      แพ็กเกจ
                    </legend>
                    <div className="mt-3 space-y-2">
                      {selection.model.packages.map((pkg) => {
                        const checked = selection.pkg.code === pkg.code;
                        return (
                          <label
                            key={pkg.code}
                            className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                              checked
                                ? "border-blue-500 bg-blue-50"
                                : "border-[#c6d9ec] bg-white hover:border-blue-300"
                            }`}
                          >
                            <input
                              type="radio"
                              name="packageChoice"
                              value={pkg.code}
                              checked={checked}
                              onChange={() => setPackageCode(pkg.code)}
                              className="mt-1 h-5 w-5 shrink-0 accent-blue-700"
                            />
                            <span>
                              <span className="block text-sm font-semibold text-slate-950">
                                {pkg.name}
                              </span>
                              <span className="mt-1 block text-xs leading-5 text-slate-600">
                                {pkg.description}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset id="installment-months" className="mt-5">
                    <legend className="text-sm font-semibold text-slate-950">
                      ระยะเวลาผ่อน
                    </legend>
                    <div className="mt-3 grid gap-2 sm:grid-cols-3">
                      {getInstallmentOptions(selection.model).map((option) => {
                        const checked =
                          selection.installmentMonths === option.months;
                        return (
                          <label
                            key={option.months}
                            className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border p-3 transition ${
                              checked
                                ? "border-blue-500 bg-blue-50"
                                : "border-[#c6d9ec] bg-white hover:border-blue-300"
                            }`}
                          >
                            <input
                              type="radio"
                              name="installmentChoice"
                              value={option.months}
                              checked={checked}
                              onChange={() =>
                                setInstallmentMonths(option.months)
                              }
                              aria-describedby={
                                selection.installmentMonths
                                  ? "installment-months-note"
                                  : "installment-months-note installment-months-error"
                              }
                              className="h-5 w-5 shrink-0 accent-blue-700"
                            />
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-slate-950">
                                {option.months} เดือน
                              </span>
                              {option.monthlyPrice !== null &&
                              option.monthlyPrice !== undefined ? (
                                <span className="mt-0.5 block text-xs text-slate-600">
                                  {option.monthlyPrice.toLocaleString("th-TH")}{" "}
                                  บาท/เดือน
                                </span>
                              ) : null}
                              {option.interestRate !== null &&
                              option.interestRate !== undefined ? (
                                <span className="mt-0.5 block text-xs text-slate-600">
                                  ดอกเบี้ย {option.interestRate}%
                                </span>
                              ) : null}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <p
                      id="installment-months-note"
                      className="mt-2 text-xs leading-5 text-slate-600"
                    >
                      ค่างวดและเงื่อนไขจะแจ้งหลังผ่านการอนุมัติ
                    </p>
                    {!selection.installmentMonths ? (
                      <p
                        id="installment-months-error"
                        className="mt-1.5 text-xs font-medium text-amber-800"
                      >
                        กรุณาเลือกระยะเวลาผ่อนก่อนไปที่แบบฟอร์ม
                      </p>
                    ) : null}
                  </fieldset>

                  <p className="mt-4 text-xs leading-6 text-slate-600">
                    {selection.model.footnote}
                  </p>
                </div>
              ) : (
                <div className="mt-6 rounded-2xl border border-dashed border-[#b9d0e6] bg-white/50 p-5 text-sm leading-6 text-slate-600">
                  เลือกรุ่นด้านบนเพื่อดูรายละเอียดแพ็กเกจและเงื่อนไขก่อนลงทะเบียน
                </div>
              )}
            </div>
          ) : (
            <div className="mt-8 rounded-3xl border border-[#c6d9ec] bg-white p-6 text-center shadow-sm shadow-blue-900/5 sm:p-8">
              <h2 className="text-xl font-bold text-slate-950">
                ยังไม่มีข้อเสนอ {selectedBrand?.displayName ?? "ความจุนี้"}{" "}
                ที่เปิดลงทะเบียนในรอบนี้
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-slate-600">
                {selectedBrand?.upcomingNote ??
                  "กรุณากลับไปดูข้อเสนอที่เปิดลงทะเบียนอยู่"}
              </p>
              <button
                type="button"
                onClick={() => {
                  const fallbackBrand = BRANDS.find(
                    (brand) =>
                      brand.available && brand.id !== selectedBrand?.id,
                  );
                  if (fallbackBrand) handleSelectBrand(fallbackBrand);
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0f2e52] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#17406e]"
              >
                กลับไปดูข้อเสนอที่เปิดลงทะเบียน
                <IconArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </section>

      <section
        id="register"
        className="relative scroll-mt-20 border-t border-[#c9dbee] bg-[#f4f9fe] py-20 sm:py-24"
      >
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-800">
              ขั้นตอนที่ 3
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              ลงทะเบียนจองสิทธิ์
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-700">
              ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ (ไม่ใช่การจองเครื่อง)
              ตรวจสอบข้อเสนอที่เลือก แล้วกรอกชื่อ-นามสกุล เลขบัตรประชาชน
              เบอร์โทร อีเมล แนบรูปบัตรประชาชนและ Statement ย้อนหลัง 6 เดือน
              พร้อมให้ความยินยอม
              การลงทะเบียนจะเสร็จสมบูรณ์เมื่อท่านกดลิงก์ยืนยันในอีเมล (ลิงก์ใช้ได้ 30 นาที)
              เจ้าหน้าที่จะติดต่อกลับผ่าน Call Center{" "}
              <a
                href={`tel:${CAMPAIGN.callCenterTel}`}
                className="font-semibold text-blue-800 underline"
              >
                {CAMPAIGN.callCenter}
              </a>
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              แนะนำให้เตรียมรูปบัตรประชาชนและ Statement ย้อนหลัง 6 เดือนให้พร้อมก่อนเริ่มกรอก
            </p>
          </div>

          <div className="mt-8 rounded-3xl border border-[#c6d9ec] bg-white p-5 shadow-sm shadow-blue-900/5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-800">
                  สรุปข้อเสนอที่เลือก
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-950">
                  {selection
                    ? selection.model.model
                    : "ยังไม่ได้เลือกรุ่นและแพ็กเกจ"}
                </h3>
              </div>
              <a
                href="#choose-device"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#b9d0e6] px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-[#e2ecf7]"
              >
                เปลี่ยนตัวเลือก
              </a>
            </div>

            {selection ? (
              <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
                <Image
                  src={selection.model.image}
                  alt=""
                  width={80}
                  height={80}
                  sizes="80px"
                  className="h-20 w-20 shrink-0 rounded-2xl object-cover ring-1 ring-blue-900/10"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-950">
                    {selection.model.model}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    {selection.pkg.name}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
                    <span>ดาวน์ {selection.model.downPayment} บาท*</span>
                    <span
                      className={
                        selection.installmentMonths ? undefined : "text-amber-800"
                      }
                    >
                      {selection.installmentMonths
                        ? `ผ่อน ${selection.installmentMonths} เดือน*`
                        : "ยังไม่ได้เลือกระยะเวลาผ่อน"}
                    </span>
                    {offerInterestRate !== null ? (
                      <span>ดอกเบี้ย {offerInterestRate}%*</span>
                    ) : null}
                    <span>แจ้งค่างวดหลังอนุมัติ</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm leading-6 text-slate-600">
                เลือกรุ่นและแพ็กเกจจากขั้นตอนที่ 2 ก่อน
                เพื่อให้แบบฟอร์มบันทึกข้อเสนอที่ถูกต้อง
              </p>
            )}

            <p className="mt-4 border-t border-[#d5e3f1] pt-4 text-xs leading-6 text-slate-600">
              *เฉพาะผู้ที่ผ่านการอนุมัติ
              รายละเอียดเงื่อนไขเพิ่มเติมจะแจ้งให้ทราบผ่านช่องทางสาธารณะของ NEXT ETT
            </p>
          </div>

          <div className="mt-6">
            <RegistrationForm
              selection={selection}
              source={tracking.source}
              campaignCode={tracking.campaignCode}
              submissionKey={submissionKey}
              turnstileSiteKey={turnstileSiteKey}
            />
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#c6d9ec] bg-white p-4 text-xs leading-5 text-slate-700">
              <IconPhone className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
              <span>
                เจ้าหน้าที่จะติดต่อกลับผ่าน Call Center {CAMPAIGN.callCenter}{" "}
                {CAMPAIGN.contactHours}
              </span>
            </div>
            <div className="flex items-start gap-2.5 rounded-2xl border border-[#c6d9ec] bg-white p-4 text-xs leading-5 text-slate-700">
              <IconClock className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
              <span>
                การลงทะเบียนจองสิทธิ์เพื่อขออนุมัติไม่ใช่การอนุมัติหรือรับเครื่องทันที รอการตรวจสอบ
              </span>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
