import Image from "next/image";
import Link from "next/link";
import { CAMPAIGN_MEDIA } from "@/lib/campaign-media";
import { CAMPAIGN } from "@/lib/catalog";
import { BRAND_URL, SITE_NAME, SITE_URL } from "@/lib/site";
import { buildRegisterEntryHref } from "@/lib/visit-tracking";
import {
  IconArrowRight,
  IconCalendar,
  IconChevronDown,
  IconClock,
  IconDocument,
  IconIdCard,
  IconInfo,
  IconPackage,
  IconPhone,
  IconShield,
  IconSparkles,
  IconTag,
  IconWallet,
} from "./components/icons";
import { BannerCarousel } from "./components/banner-carousel";
import { CampaignPoster } from "./components/campaign-poster";
import { CampaignWideBand } from "./components/campaign-wide-band";
import { MobileRegisterBar } from "./components/mobile-register-bar";
import { SiteFooter } from "./components/site-footer";
import { SiteHeader } from "./components/site-header";
import { StructuredData } from "./components/structured-data";

const HOME_DESCRIPTION =
  "ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ iPhone 18 Pro Max ความจุ 256GB หรือ 512GB พร้อมแพ็กเกจจริงใจ ดาวน์ 0 บาท ผ่อนได้ 6 / 12 / 24 เดือน ระหว่าง 21 ธ.ค. 2569 – 31 ม.ค. 2570 เจ้าหน้าที่จะติดต่อกลับเพื่อแจ้งเงื่อนไข";

export const metadata = {
  alternates: { canonical: "/" },
  title: {
    absolute: "iPhone 18 Pro Max ดาวน์ 0 บาท ผ่อนได้ 6 / 12 / 24 เดือน | NEXT ETT",
  },
  description: HOME_DESCRIPTION,
};

const STEPS = [
  {
    number: "01",
    title: "สแกน QR หรือเข้าหน้าแคมเปญ",
    description:
      "เปิดลิงก์ผ่านมือถือหรือสแกน QR Code ของแคมเปญเพื่อเริ่มต้นลงทะเบียน",
    Icon: IconSparkles,
  },
  {
    number: "02",
    title: "เลือกเครื่องและแพ็กเกจ",
    description:
      "เลือกความจุ 256GB หรือ 512GB ของ iPhone 18 Pro Max พร้อมแพ็กเกจและระยะเวลาผ่อน 6 / 12 / 24 เดือน แล้วอ่านเงื่อนไขสำคัญ",
    Icon: IconPhone,
  },
  {
    number: "03",
    title: "กรอกข้อมูลลงทะเบียน",
    description:
      "กรอกชื่อ-นามสกุล เลขบัตรประชาชน เบอร์โทร อีเมล แนบรูปบัตรประชาชนและ Statement ย้อนหลัง 6 เดือน และให้ความยินยอม จากนั้นกดลิงก์ยืนยันในอีเมลภายใน 30 นาที การลงทะเบียนจึงจะเสร็จสมบูรณ์",
    Icon: IconDocument,
  },
  {
    number: "04",
    title: "รอเจ้าหน้าที่ติดต่อกลับ",
    description: `ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติแล้ว เจ้าหน้าที่จะติดต่อกลับผ่าน Call Center ${CAMPAIGN.callCenter} เพื่อตรวจสอบคุณสมบัติและพิจารณาอนุมัติ จากนั้นแจ้งค่าใช้จ่ายและเงื่อนไขสัญญาก่อนทำสัญญาและรับเครื่อง`,
    Icon: IconClock,
  },
];

const LAUNCH_PERKS = [
  {
    title: "ดาวน์ 0 บาท",
    detail: "เริ่มผ่อนได้โดยไม่ต้องใช้เงินดาวน์*",
    Icon: IconWallet,
  },
  {
    title: "ผ่อนได้ 6 / 12 / 24 เดือน",
    detail:
      "เลือกระยะเวลาผ่อน 6 / 12 / 24 เดือน ค่างวดและดอกเบี้ย (ถ้ามี) เจ้าหน้าที่จะแจ้งหลังผ่านการอนุมัติและก่อนทำสัญญา",
    Icon: IconCalendar,
  },
  {
    title: "สัญญาตามระยะเวลาที่เลือก",
    detail:
      "สัญญาใช้บริการ 6 / 12 / 24 เดือน ตามระยะเวลาผ่อนที่เลือก รายละเอียดสัญญาเจ้าหน้าที่จะแจ้งให้ทราบหลังผ่านการอนุมัติ ก่อนทำสัญญา",
    Icon: IconDocument,
  },
  {
    title: "เบอร์สวยระดับ VIP",
    detail:
      "ท่านเลือกเบอร์สวยเองได้จากรายการที่มีให้ ค่าใช้จ่ายเป็นไปตามเงื่อนไขสัญญาตามระยะเวลาผ่อนที่เลือก และจะแจ้งให้ทราบหลังผ่านการอนุมัติ",
    Icon: IconSparkles,
  },
  {
    title: "แพ็กเกจจริงใจ",
    detail:
      "แพ็กเกจรายเดือนที่เจ้าหน้าที่จะอธิบายค่าบริการรายเดือนให้ทราบหลังผ่านการอนุมัติ ก่อนทำสัญญา",
    Icon: IconPackage,
  },
  {
    title: "จำกัดเพียง 99 เครื่อง",
    detail: "จำกัด 99 เครื่อง เฉพาะ iPhone 18 Pro Max รวมทุกความจุ",
    Icon: IconTag,
  },
];

const FAQS = [
  {
    question: "ใครสามารถลงทะเบียนได้บ้าง",
    answer:
      "ผู้สนใจที่อายุ 18 ปีบริบูรณ์ขึ้นไป สามารถให้ข้อมูลติดต่อได้จริงและมีคุณสมบัติครบถ้วนตามเงื่อนไขของแคมเปญและหลักเกณฑ์การอนุมัติของ NEXT ETT เจ้าหน้าที่จะตรวจสอบคุณสมบัติอีกครั้งก่อนยืนยันข้อเสนอ ผู้สมัครที่อายุต่ำกว่า 20 ปี ต้องได้รับความยินยอมจากผู้แทนโดยชอบธรรมก่อนทำสัญญา",
  },
  {
    question: "ลงทะเบียนแล้วได้รับเครื่องทันทีหรือไม่",
    answer:
      "ไม่ใช่ การลงทะเบียนนี้คือ “ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ” เป็นการแจ้งความประสงค์เข้าสู่การตรวจสอบและขอให้เจ้าหน้าที่ติดต่อกลับเท่านั้น ไม่ถือเป็นการจองเครื่อง การอนุมัติ การทำสัญญา หรือการรับเครื่องทันที ลำดับขั้นตอนคือ จองสิทธิ์ → ตรวจสอบและอนุมัติ → แจ้งค่าใช้จ่ายและเงื่อนไขสัญญา → ทำสัญญา → รับเครื่อง",
  },
  {
    question: "มีค่าใช้จ่ายอะไรบ้าง",
    answer:
      "ข้อเสนอหลักของแคมเปญคือดาวน์ 0 บาท เลือกระยะเวลาผ่อนได้ 6 / 12 / 24 เดือน นอกจากค่างวดแล้วอาจมีดอกเบี้ย ค่าบริการรายเดือนของแพ็กเกจ ค่าบริการส่วนเกิน ค่าใช้จ่ายเมื่อรับเครื่อง ค่าจัดส่ง ค่าธรรมเนียม หรือภาษี เจ้าหน้าที่จะแจ้งยอดชำระและเงื่อนไขฉบับเต็มหลังผ่านการอนุมัติและก่อนทำสัญญา",
  },
  {
    question: "ต้องเตรียมเอกสารอะไรและต้องใช้บัตรประชาชนหรือไม่",
    answer:
      "ต้องใช้ทั้งบัตรประชาชนและ Statement แบบฟอร์มนี้ขอเลขบัตรประชาชน 13 หลัก รูปบัตรประชาชนด้านหน้า และ Statement ย้อนหลัง 6 เดือน เพื่อตรวจสอบและยืนยันตัวตน เมื่อเจ้าหน้าที่ติดต่อกลับ ท่านอาจต้องแสดงเอกสารเพิ่มเติมเพื่อตรวจสอบคุณสมบัติ",
  },
  {
    question: "เจ้าหน้าที่จะติดต่อกลับเมื่อใด",
    answer: `หลังท่านยืนยันอีเมลแล้ว เจ้าหน้าที่จะทยอยติดต่อกลับผ่าน Call Center ${CAMPAIGN.callCenter} ${CAMPAIGN.contactHours} หากท่านไม่สะดวกในเวลาที่ติดต่อ สามารถแจ้งเลื่อนได้`,
  },
  {
    question: "ความจุ สี และสต็อกเครื่องเป็นอย่างไร",
    answer:
      "ท่านเลือกความจุ 256GB หรือ 512GB ได้ที่หน้าลงทะเบียน แคมเปญจำกัด 99 เครื่อง เฉพาะ iPhone 18 Pro Max รวมทุกความจุ ส่วนสีขึ้นอยู่กับสต็อกจริง เจ้าหน้าที่จะยืนยันกับท่านก่อนทำสัญญา",
  },
  {
    question: "ยกเลิกหรือแก้ไขข้อมูลที่ลงทะเบียนไว้ได้อย่างไร",
    answer: `ท่านแจ้งยกเลิกหรือแก้ไขได้ที่ Call Center ${CAMPAIGN.callCenter} หรืออีเมล ${CAMPAIGN.contactEmail} พร้อมชื่อ-นามสกุลและเบอร์โทรที่ใช้ลงทะเบียน การยกเลิกก่อนทำสัญญาไม่มีค่าใช้จ่าย ส่วนสิทธิ์ตามกฎหมายคุ้มครองข้อมูลส่วนบุคคล ส่งคำขอมาที่ ${CAMPAIGN.privacyEmail}`,
  },
  {
    question: "มีรุ่นใดให้เลือกบ้าง",
    answer:
      "ขณะนี้เปิดลงทะเบียนข้อเสนอเฉพาะ iPhone 18 Pro Max ความจุ 256GB และ 512GB โดยรายการที่เปิดรับอาจเปลี่ยนแปลงตามสต็อกและเงื่อนไขของแคมเปญ",
  },
  {
    question: "เปิดเบอร์ใหม่หรือย้ายค่ายได้หรือไม่",
    answer:
      "ข้อเสนอนี้เป็นการเปิดเบอร์ใหม่กับ NEXT ETT ในนามของผู้สมัครเองเท่านั้น ข้อเสนอนี้ยังไม่รองรับการย้ายค่าย เจ้าหน้าที่จะแจ้งวิธีเปิดเบอร์หลังผ่านการอนุมัติและก่อนทำสัญญา",
  },
  {
    question: "เลือกเบอร์สวยเองได้หรือไม่",
    answer:
      "ได้ ท่านเลือกเบอร์สวยเองได้จากรายการที่มีให้ ค่าใช้จ่ายเป็นไปตามเงื่อนไขสัญญาตามระยะเวลาผ่อนที่เลือก และจะแจ้งให้ทราบหลังผ่านการอนุมัติ",
  },
  {
    question: "ดาวน์ 0 บาท ครอบคลุมอะไรบ้าง",
    answer:
      "หมายถึงเงินดาวน์เท่านั้น ไม่รวมค่างวดเครื่อง ค่าแพ็กเกจรายเดือน และค่าใช้จ่ายอื่น หลังผ่านการอนุมัติและก่อนทำสัญญา เจ้าหน้าที่จะแจ้งค่างวดและดอกเบี้ย (ถ้ามี) ค่าแพ็กเกจ ค่าใช้จ่ายที่ต้องชำระเมื่อรับเครื่อง ค่าจัดส่ง และยอดรวมตลอดสัญญาเป็นลายลักษณ์อักษร",
  },
  {
    question: "99 เครื่องนับสิทธิ์อย่างไร",
    answer:
      "นับสิทธิ์ตามลำดับผู้ที่ยืนยันอีเมลก่อนและผ่านเงื่อนไข จนครบ 99 เครื่อง รายการที่ยังไม่ยืนยันอีเมลจะไม่ถูกนับและไม่ถูกนำไปพิจารณา ลิงก์ยืนยันมีอายุ 30 นาที จึงควรยืนยันทันที ทั้งนี้ยังต้องผ่านเงื่อนไขด้วย การยืนยันอีเมลก่อนไม่ได้รับประกันว่าจะได้รับเครื่อง",
  },
  {
    question: "จองสิทธิ์ได้กี่เครื่องต่อคน",
    answer:
      "จำกัด 1 เครื่องต่อ 1 ท่าน การลงทะเบียนไม่ถือเป็นการจองเครื่อง เมื่อครบ 99 เครื่องแล้วจะประกาศผ่านช่องทางสาธารณะของ NEXT ETT",
  },
  {
    question: "อายุเท่าไรจึงลงทะเบียนได้",
    answer:
      "ต้องมีอายุ 18 ปีบริบูรณ์ขึ้นไป หากอายุต่ำกว่า 20 ปี ต้องได้รับความยินยอมจากผู้แทนโดยชอบธรรมก่อนทำสัญญา",
  },
  {
    question: "ยกเลิกสัญญาก่อนกำหนดได้หรือไม่",
    answer:
      "สัญญามีระยะเวลาตามระยะเวลาผ่อนที่ผู้สมัครเลือก (6 / 12 / 24 เดือน) ค่าใช้จ่ายกรณียกเลิกสัญญาก่อนครบกำหนดจะระบุในสัญญา เจ้าหน้าที่จะแจ้งให้ทราบหลังผ่านการอนุมัติและก่อนทำสัญญา ส่วนการชำระล่าช้าและการระงับบริการเป็นไปตามที่ระบุในสัญญา",
  },
  {
    question: "จะรู้ได้อย่างไรว่าเป็นเจ้าหน้าที่จริง",
    answer: `เจ้าหน้าที่จะติดต่อผ่าน Call Center ${CAMPAIGN.callCenter} และไม่ขอรหัส OTP รหัสผ่าน หรือให้โอนเงินก่อนทำสัญญา หากไม่แน่ใจให้วางสายแล้วโทรกลับ Call Center ${CAMPAIGN.callCenter}`,
  },
  {
    question: "จัดส่งเครื่องเมื่อใด",
    answer:
      "เครื่องจะทยอยส่งตั้งแต่เดือนกุมภาพันธ์ 2570 วิธีจัดส่ง ค่าจัดส่ง และการรับประกัน เจ้าหน้าที่จะแจ้งให้ทราบหลังผ่านการอนุมัติและก่อนทำสัญญา",
  },
  {
    question: "เครื่องเป็นของท่านเมื่อใด",
    answer:
      "ท่านทำสัญญากับ NEXT ETT และกรรมสิทธิ์ในเครื่องจะเป็นของท่านเมื่อครบสัญญาตามระยะเวลาผ่อนที่เลือก (6 / 12 / 24 เดือน)",
  },
];

const HOME_STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${BRAND_URL}#organization`,
      name: SITE_NAME,
      alternateName: "NEXTETT",
      url: BRAND_URL,
      logo: `${SITE_URL}/icons/icon-512.png`,
      contactPoint: {
        "@type": "ContactPoint",
        telephone: `+66${CAMPAIGN.callCenterTel.slice(1)}`,
        contactType: "customer service",
        availableLanguage: "th",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}#website`,
      name: SITE_NAME,
      url: SITE_URL,
      inLanguage: "th",
      publisher: { "@id": `${BRAND_URL}#organization` },
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#e2ecf7] pb-32 text-slate-900 md:pb-0">
      <StructuredData data={HOME_STRUCTURED_DATA} />
      <a
        href="#offers"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-slate-950"
      >
        ข้ามไปดูข้อเสนอ
      </a>
      <SiteHeader />

      <main>
        <section
          id="hero"
          className="relative overflow-hidden border-b border-[#c9dbee] bg-[#e2ecf7]"
        >
          <div className="hero-glow absolute inset-0" aria-hidden="true" />
          <div
            className="bg-grid absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]"
            aria-hidden="true"
          />
          <div className="animate-fade-up">
            <BannerCarousel />
          </div>

          <div className="relative mx-auto w-full max-w-6xl px-4 pb-14 pt-8 sm:px-6 sm:pb-16 sm:pt-10">
            <div className="mt-12 grid items-center gap-14 sm:mt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8">
              <div className="animate-fade-up">
                <p className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/70 px-4 py-1.5 text-xs font-semibold text-blue-900 backdrop-blur">
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                    aria-hidden="true"
                  />
                  {CAMPAIGN.periodShort}
                </p>

                <h1 className="mt-6 min-w-0 text-[1.6rem] font-bold leading-[1.3] tracking-tight text-slate-950 min-[400px]:text-4xl sm:text-5xl lg:text-[3.1rem]">
                  <span className="block whitespace-nowrap">iPhone 18 Pro Max</span>{" "}
                  <span className="block whitespace-nowrap bg-gradient-to-r from-blue-800 via-blue-900 to-slate-900 bg-clip-text py-[0.2em] -my-[0.1em] leading-[1.5] text-transparent">
                    ดาวน์ 0 บาท
                  </span>{" "}
                  <span className="block bg-gradient-to-r from-blue-800 via-blue-900 to-slate-900 bg-clip-text py-[0.2em] -my-[0.1em] leading-[1.5] text-transparent">
                    ผ่อนได้ 6 / 12 / 24 เดือน
                  </span>
                </h1>

                <p className="mt-5 max-w-xl text-base leading-8 text-slate-700 sm:text-lg">
                  เลือก iPhone 18 Pro Max ความจุ 256GB หรือ
                  512GB พร้อมแพ็กเกจจริงใจ
                  ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติออนไลน์ได้ในไม่กี่ขั้นตอน
                  แล้วรอเจ้าหน้าที่ติดต่อกลับเพื่อตรวจสอบคุณสมบัติและแจ้งเงื่อนไข
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href={buildRegisterEntryHref("home_start")}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0f2e52] px-7 py-4 text-base font-bold text-white shadow-xl shadow-blue-900/20 transition hover:bg-[#17406e]"
                  >
                    เริ่มลงทะเบียน
                    <IconArrowRight className="h-5 w-5" />
                  </Link>
                  <a
                    href="#how-it-works"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[#b9d0e6] bg-white/70 px-7 py-4 text-base font-semibold text-slate-900 transition hover:bg-white"
                  >
                    ดูขั้นตอนการจองสิทธิ์
                  </a>
                </div>

                <p className="mt-4 max-w-xl text-xs leading-6 text-slate-600">
                  *เฉพาะผู้ที่ผ่านการอนุมัติ
                  รายละเอียดเงื่อนไขเพิ่มเติมจะแจ้งให้ทราบผ่านช่องทางสาธารณะของ NEXT ETT
                  การลงทะเบียนเป็นการจองสิทธิ์เพื่อขออนุมัติ ไม่ใช่การอนุมัติ การจองเครื่อง
                  การทำสัญญา หรือการรับเครื่องทันที
                </p>

                <dl className="mt-8 grid max-w-lg grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-[#c3d7ea] bg-white/70 px-4 py-3.5 shadow-sm backdrop-blur">
                    <dt className="text-sm leading-5 font-medium text-slate-600">
                      เงินดาวน์*
                    </dt>
                    <dd className="mt-1 text-lg font-bold text-slate-950">
                      0 บาท
                    </dd>
                  </div>
                  <div className="rounded-2xl border border-[#c3d7ea] bg-white/70 px-4 py-3.5 shadow-sm backdrop-blur">
                    <dt className="text-sm leading-5 font-medium text-slate-600">
                      ระยะเวลาผ่อน*
                    </dt>
                    <dd className="mt-1 text-lg font-bold text-slate-950">
                      6 / 12 / 24 เดือน
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="relative mx-auto w-full max-w-md animate-fade-up pb-12 lg:max-w-none">
                <div
                  className="absolute inset-8 rounded-full bg-gradient-to-tr from-sky-300/50 via-indigo-300/30 to-rose-300/40 blur-3xl"
                  aria-hidden="true"
                />
                <div className="relative ml-auto w-[86%] rotate-[1.5deg] overflow-hidden rounded-[2rem] border border-white/80 bg-white shadow-2xl shadow-blue-900/20 ring-1 ring-blue-900/5">
                  <Link
                    href={buildRegisterEntryHref("home_start")}
                    aria-label="เริ่มลงทะเบียน iPhone 18 Pro Max"
                    className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
                  >
                  <Image
                    src="/campaign/promo-pro-max-christmas-v2.webp"
                    alt="โปสเตอร์ iPhone 18 Pro Max ธีมคริสต์มาส ดาวน์ 0 บาท จำกัด 99 เครื่อง"
                    width={1080}
                    height={1080}
                    sizes="(max-width: 1024px) 90vw, 44vw"
                    className="h-auto w-full"
                  />
                  </Link>
                </div>
                <div className="animate-float-slow absolute -bottom-2 left-0 w-[42%] -rotate-[4deg] overflow-hidden rounded-3xl border border-white/80 bg-white shadow-2xl shadow-blue-900/25">
                  <Link
                    href={buildRegisterEntryHref("home_start")}
                    aria-label="เริ่มลงทะเบียน iPhone 18 Pro Max"
                    className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
                  >
                  <Image
                    src="/campaign/promo-pro-max-blue-v2.webp"
                    alt="โปสเตอร์ iPhone 18 Pro Max สีฟ้า ดาวน์ 0 บาท จำกัด 99 เครื่อง"
                    width={1080}
                    height={1080}
                    sizes="(max-width: 1024px) 40vw, 20vw"
                    className="h-auto w-full"
                  />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="launch"
          aria-labelledby="launch-title"
          className="relative overflow-hidden bg-gradient-to-b from-[#e2ecf7] via-[#edf5fd] to-[#f4f9fe] py-20 sm:py-24"
        >
          <div
            className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-sky-300/30 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-rose-300/25 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_90%)]"
            aria-hidden="true"
          />

          <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-stretch">
              <div className="animate-fade-up">
                <h2
                  id="launch-title"
                  className="mt-5 text-balance text-2xl min-[400px]:text-3xl font-bold leading-[1.2] tracking-tight text-slate-950 sm:text-4xl"
                >
                  ร่วมฉลองการเปิดตัว NEXT ETT
                  <span className="mt-2 block bg-gradient-to-r from-blue-700 via-slate-900 to-slate-900 bg-clip-text text-transparent">
                    พร้อมรับสิทธิพิเศษผ่อน iPhone 18 Pro Max
                  </span>
                </h2>

                <p className="mt-4 max-w-xl text-base leading-8 text-slate-700">
                  ดาวน์ 0 บาท ผ่อนได้ 6 / 12 / 24 เดือน พร้อมเบอร์สวยระดับ VIP
                  คู่กับแพ็กเกจจริงใจ ภายใต้สัญญาใช้บริการตามระยะเวลาที่เลือก
                  จำกัดเพียง 99 เครื่องเท่านั้น
                </p>

                <ul className="mt-7 grid gap-3 sm:grid-cols-2">
                  {LAUNCH_PERKS.map((perk) => (
                    <li
                      key={perk.title}
                      className="flex items-start gap-3 rounded-2xl border border-[#c6d9ec] bg-white/80 p-4 shadow-sm shadow-blue-900/5 backdrop-blur"
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e2ecf7] text-blue-800">
                        <perk.Icon className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-950">
                          {perk.title}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-600">
                          {perk.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href={buildRegisterEntryHref("home_launch")}
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-[#0f2e52] px-7 py-4 text-base font-bold text-white shadow-xl shadow-blue-900/20 transition hover:bg-[#17406e]"
                  >
                    ลงทะเบียนจองสิทธิ์
                    <IconArrowRight className="h-5 w-5" />
                  </Link>
                  <a
                    href="#offers"
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-[#b9d0e6] bg-white/70 px-7 py-4 text-base font-semibold text-slate-900 transition hover:bg-white"
                  >
                    ดูรายละเอียดข้อเสนอ
                  </a>
                </div>

                <p className="mt-4 max-w-xl text-xs leading-6 text-slate-600">
                  *เงื่อนไขเป็นไปตามหลักเกณฑ์การอนุมัติของ NEXT ETT
                  การลงทะเบียนเป็นการจองสิทธิ์เพื่อขออนุมัติ
                  ไม่ใช่การอนุมัติหรือการรับเครื่องทันที
                </p>
              </div>

              <aside className="relative flex flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#0f2e52] p-7 text-white shadow-2xl shadow-blue-900/25 sm:p-8">
                <div
                  className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-amber-400/20 blur-3xl"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -bottom-16 -left-10 h-52 w-52 rounded-full bg-sky-400/20 blur-3xl"
                  aria-hidden="true"
                />

                <div className="relative flex h-full flex-col">
                  <CampaignPoster
                    media={CAMPAIGN_MEDIA.posters.limited99}
                    href={buildRegisterEntryHref("home_launch")}
                    sizes="(max-width: 1024px) 90vw, 440px"
                    rounded=""
                    frameClassName="mb-6 overflow-hidden rounded-2xl border border-white/10 bg-[#0a1a44] shadow-lg shadow-blue-950/30"
                  />
                  <p className="text-sm font-semibold text-amber-300">
                    จำกัดเพียง
                  </p>
                  <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-6xl font-bold leading-none tracking-tight">
                      99
                    </span>
                    <span className="text-xl font-bold text-sky-100">
                      เครื่องเท่านั้น
                    </span>
                  </p>
                  <p className="mt-3 text-sm leading-6 text-sky-100/80">
                    สิทธิ์สำหรับแคมเปญฉลองการเปิดตัว NEXT ETT เท่านั้น
                  </p>

                  <div
                    className="my-6 border-t border-dashed border-white/20"
                    aria-hidden="true"
                  />

                  <dl className="space-y-4">
                    <div className="flex items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-sky-100">
                        <IconCalendar className="h-5 w-5" />
                      </span>
                      <div>
                        <dt className="text-xs font-medium text-sky-200/80">
                          เปิดให้ลงทะเบียน
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-white">
                          {CAMPAIGN.periodShort}
                        </dd>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-sky-100">
                        <IconClock className="h-5 w-5" />
                      </span>
                      <div>
                        <dt className="text-xs font-medium text-sky-200/80">
                          ทยอยจัดส่งเครื่อง
                        </dt>
                        <dd className="mt-0.5 text-sm font-semibold text-white">
                          ตั้งแต่เดือนกุมภาพันธ์ 2570
                        </dd>
                      </div>
                    </div>
                  </dl>

                  <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.06] px-4 py-3.5">
                    <p className="text-xs text-sky-200/80">
                      ติดตามรายละเอียดเพิ่มเติมได้ที่
                    </p>
                    <a
                      href="https://www.nextett.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-amber-300 underline decoration-amber-300/40 underline-offset-4 transition hover:text-amber-200"
                    >
                      www.nextett.com
                      <IconArrowRight className="h-4 w-4 -rotate-45" />
                    </a>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </section>

        <section
          id="offers"
          className="scroll-mt-20 border-t border-[#c9dbee] bg-[#f4f9fe] py-20 sm:py-24"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div>
                <div className="max-w-2xl">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-800">
                    ข้อเสนอหลัก
                  </p>
                  <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                    ดาวน์ 0 บาท ผ่อนได้ 6 / 12 / 24 เดือน*
                  </h2>
                  <p className="mt-4 text-base leading-7 text-slate-700">
                    ข้อเสนอสำหรับ iPhone 18 Pro Max ความจุ 256GB และ 512GB
                    เจ้าหน้าที่จะตรวจสอบคุณสมบัติ และแจ้งค่างวด ค่าแพ็กเกจ
                    ค่าใช้จ่ายอื่น และเงื่อนไขฉบับเต็มหลังผ่านการอนุมัติ ก่อนทำสัญญา
                  </p>
                </div>

                <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-2">
                  <div className="rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-sm shadow-blue-900/5">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#e2ecf7] text-blue-800">
                      <IconWallet className="h-5 w-5" />
                    </span>
                    <p className="mt-5 text-3xl font-bold text-slate-950">
                      0 บาท
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-slate-800">
                      เงินดาวน์*
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      ไม่ต้องใช้เงินดาวน์ เฉพาะผู้ที่ผ่านการอนุมัติ
                    </p>
                  </div>
                  <div className="rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-sm shadow-blue-900/5">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-rose-50 text-rose-700">
                      <IconCalendar className="h-5 w-5" />
                    </span>
                    <p className="mt-5 text-3xl font-bold text-slate-950">
                      6 / 12 / 24 เดือน
                    </p>
                    <h3 className="mt-1 text-sm font-semibold text-slate-800">
                      ระยะเวลาผ่อน*
                    </h3>
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      เลือกระยะเวลาผ่อนได้ 6 / 12 / 24 เดือน
                      โดยแบ่งชำระเป็นรายเดือนตามระยะเวลาที่เลือก
                      ค่างวดและดอกเบี้ย (ถ้ามี) เจ้าหน้าที่จะแจ้งให้ทราบหลังผ่านการอนุมัติและก่อนทำสัญญา
                    </p>
                  </div>
                  {/*  */}
                </div>

                <div
                  role="note"
                  className="mt-6 flex flex-col gap-4 rounded-3xl border border-amber-300/80 bg-[#fff8ea] p-5 sm:flex-row sm:items-start sm:p-6"
                >
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-800">
                    <IconInfo className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold text-amber-950">
                      การลงทะเบียนนี้ไม่ใช่การอนุมัติหรือการรับเครื่อง
                    </h3>
                    <p className="mt-2 text-sm leading-7 text-slate-700">
                      เป็นการจองสิทธิ์เพื่อขออนุมัติและขอให้เจ้าหน้าที่ติดต่อกลับเท่านั้น
                      ไม่ถือเป็นการอนุมัติ การจองเครื่อง
                      การทำสัญญา หรือการรับเครื่องทันที รวมถึงไม่ผูกพันให้ท่านต้องทำสัญญา
                      ค่าใช้จ่ายอื่นนอกเหนือจากค่างวด เช่น
                      ค่าบริการรายเดือนส่วนเกิน ค่าบริการต่างประเทศ ค่าธรรมเนียม
                      และภาษี อาจมีผลตามแพ็กเกจและสัญญาที่ได้รับแจ้ง
                    </p>
                  </div>
                </div>
              </div>

              <div className="hidden lg:block">
                <div className="h-full ">
                  {/* <CampaignPoster
                    media={CAMPAIGN_MEDIA.posters.glacier}
                    sizes="340px"
                    href={buildRegisterEntryHref("home_offer_poster")}
                    imageClassName="transition duration-500 group-hover:scale-[1.02]"
                  /> */}
                  <Link
                    href={buildRegisterEntryHref("home_offer_poster")}
                    aria-label="เริ่มลงทะเบียน iPhone 18 Pro Max"
                    className="block h-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
                  >
                  <Image
                    src={"/campaign/hero-glacier-mobile-v2.webp"}
                    alt="โปสเตอร์ iPhone 18 Pro Max ดาวน์ 0 บาท"
                    width={1280}
                    height={1000}
                    className="object-contain h-full "
                  ></Image>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-label="ลงทะเบียนจองสิทธิ์ iPhone 18 Pro Max"
          className="hidden bg-gradient-to-b from-[#f4f9fe] to-[#e2ecf7] py-12 sm:py-14 md:block"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <CampaignWideBand
              media={CAMPAIGN_MEDIA.wide.ctaBand}
              href={buildRegisterEntryHref("home_wide_band")}
              sizes="(max-width: 1152px) 100vw, 1104px"
            />
          </div>
        </section>

        <section
          id="how-it-works"
          className="relative scroll-mt-20 overflow-hidden border-t border-[#c9dbee] bg-[#e2ecf7] py-20 sm:py-24"
        >
          <div
            className="bg-grid pointer-events-none absolute inset-0 opacity-40"
            aria-hidden="true"
          />
          <div className="relative mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-800">
                  ขั้นตอนการจองสิทธิ์
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                  4 ขั้นตอนลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ
                </h2>
                <p className="mt-4 text-base leading-7 text-slate-700">
                  กรุณาเตรียมรูปบัตรประชาชนและ Statement ย้อนหลัง 6 เดือนให้พร้อมก่อนลงทะเบียน
                  เจ้าหน้าที่จะติดต่อกลับเพื่อตรวจสอบคุณสมบัติและแจ้งเงื่อนไข
                </p>
              </div>
              <div className="hidden lg:block">
                <CampaignPoster
                  media={CAMPAIGN_MEDIA.wide.howItWorks}
                  href={buildRegisterEntryHref("home_choose_model")}
                  sizes="360px"
                />
              </div>
            </div>

            <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step) => (
                <li
                  key={step.number}
                  className="relative rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-sm shadow-blue-900/5"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-[#dbeafe] to-rose-50 text-blue-800">
                      <step.Icon className="h-5 w-5" />
                    </span>
                    <span className="font-mono text-2xl font-bold text-slate-600">
                      {step.number}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>

            <div className="mt-8 flex flex-col items-start justify-between gap-5 rounded-3xl border border-[#c6d9ec] bg-gradient-to-r from-white via-[#f7fbff] to-rose-50 p-6 shadow-sm shadow-blue-900/5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <IconIdCard className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
                <p className="max-w-2xl text-sm leading-7 text-slate-700">
                  แบบฟอร์มต้องใช้เลขบัตรประชาชน 13 หลัก รูปบัตรประชาชนด้านหน้า
                  และ Statement ย้อนหลัง 6 เดือน
                </p>
              </div>
              <Link
                href={buildRegisterEntryHref("home_choose_model")}
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#0f2e52] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#17406e]"
              >
                เลือกรุ่นและลงทะเบียน
                <IconArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>

        <section
          id="faq"
          className="scroll-mt-20 border-t border-[#c9dbee] bg-[#f4f9fe] py-20 sm:py-24"
        >
          <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-blue-800">
                คำตอบก่อนตัดสินใจ
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                คำถามที่พบบ่อยและเงื่อนไขสำคัญ
              </h2>
            </div>

            <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="space-y-3">
                {FAQS.map((faq) => (
                  <details
                    key={faq.question}
                    className="group rounded-2xl border border-[#c6d9ec] bg-white shadow-sm shadow-blue-900/5 open:border-blue-300 open:bg-[#fbfdff]"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-base font-semibold text-slate-950 marker:hidden [&::-webkit-details-marker]:hidden">
                      <span>{faq.question}</span>
                      <IconChevronDown className="h-5 w-5 shrink-0 text-slate-600 transition duration-200 group-open:rotate-180" />
                    </summary>
                    <p className="px-5 pb-5 text-sm leading-7 text-slate-600">
                      {faq.answer}
                    </p>
                  </details>
                ))}
              </div>

              <aside className="space-y-4">
                <div className="hidden lg:block">
                  <CampaignPoster
                    media={CAMPAIGN_MEDIA.wide.faqPoster}
                    href={buildRegisterEntryHref("home_offer_poster")}
                    sizes="340px"
                    frameClassName="overflow-hidden rounded-3xl border border-[#c6d9ec] bg-[#0f2e52] p-1.5 shadow-sm shadow-blue-900/5"
                    rounded="rounded-[1.35rem]"
                  />
                </div>
                <div className="rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-sm shadow-blue-900/5">
                  <span className="grid h-10 w-10 place-items-center rounded-2xl bg-amber-100 text-amber-800">
                    <IconInfo className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-950">
                    เงื่อนไขสำคัญ
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-sm leading-6 text-slate-600">
                    <li>• ดาวน์ 0 บาท ผ่อนได้ 6 / 12 / 24 เดือน* (ดาวน์ไม่รวมค่างวดและค่าแพ็กเกจ)</li>
                    <li>• ต้องผ่านการอนุมัติของ NEXT ETT เปิดเบอร์ใหม่ในนามตนเอง ไม่ย้ายค่าย</li>
                    <li>• ท่านทำสัญญากับ NEXT ETT และกรรมสิทธิ์ในเครื่องจะเป็นของท่านเมื่อครบสัญญาตามระยะเวลาที่เลือก (6 / 12 / 24 เดือน)</li>
                    <li>• อายุ 18 ปีบริบูรณ์ขึ้นไป (ต่ำกว่า 20 ปีต้องมีผู้แทนโดยชอบธรรมยินยอม)</li>
                    <li>• จำกัด 1 เครื่องต่อ 1 ท่าน การลงทะเบียนไม่ใช่การจองเครื่อง</li>
                    <li>• นับสิทธิ์เฉพาะผู้ที่ยืนยันอีเมลภายใน 30 นาที เรียงตามผู้ที่ยืนยันก่อนและผ่านเงื่อนไข จนครบ 99 เครื่อง (ไม่ยืนยัน ไม่นับและไม่พิจารณา)</li>
                    <li>• เจ้าหน้าที่ไม่ขอ OTP หรือให้โอนเงินก่อนทำสัญญา</li>
                    <li>• ทยอยส่งเครื่องตั้งแต่เดือนกุมภาพันธ์ 2570 สีขึ้นอยู่กับสต็อกจริง</li>
                  </ul>
                  <Link
                    href="/terms"
                    className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-blue-800 underline decoration-blue-700/30 underline-offset-4 hover:text-blue-950"
                  >
                    อ่านเงื่อนไขและข้อกำหนดฉบับเต็ม
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-sm shadow-blue-900/5">
                  <span className="grid h-10 w-10 place-items-center rounded-2xl bg-emerald-50 text-emerald-700">
                    <IconShield className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-slate-950">
                    ความเป็นส่วนตัวของข้อมูล
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    เราเก็บชื่อ-นามสกุล เลขบัตรประชาชน เบอร์โทร อีเมล
                    รูปบัตรประชาชน Statement ย้อนหลัง 6 เดือน
                    และข้อเสนอที่ท่านสนใจ รวมถึงระยะเวลาผ่อนที่สนใจ
                    รหัสเปิดไฟล์ Statement (ถ้ามี) และพื้นที่ที่สะดวก (ถ้าระบุ)
                    เพื่อยืนยันตัวตน ตรวจสอบคุณสมบัติ และให้เจ้าหน้าที่ติดต่อกลับเรื่องนี้
                  </p>
                  <Link
                    href="/privacy"
                    className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-emerald-800 underline decoration-emerald-700/30 underline-offset-4 hover:text-emerald-950"
                  >
                    อ่านประกาศความเป็นส่วนตัว
                    <IconArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                <div className="rounded-3xl border border-[#c6d9ec] bg-white p-6 shadow-sm shadow-blue-900/5">
                  <h3 className="text-base font-bold text-slate-950">
                    ต้องการความช่วยเหลือ?
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-slate-600">
                    ติดต่อทีมแคมเปญได้ที่{" "}
                    <a
                      href={`mailto:${CAMPAIGN.contactEmail}`}
                      className="font-medium text-blue-800 underline decoration-blue-700/30 underline-offset-4 hover:text-blue-950"
                    >
                      {CAMPAIGN.contactEmail}
                    </a>{" "}
                    หรือโทร Call Center{" "}
                    <a
                      href={`tel:${CAMPAIGN.callCenterTel}`}
                      className="font-medium text-blue-800 underline decoration-blue-700/30 underline-offset-4 hover:text-blue-950"
                    >
                      {CAMPAIGN.callCenter}
                    </a>{" "}
                    {CAMPAIGN.contactHours}
                  </p>
                </div>
              </aside>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <MobileRegisterBar />
    </div>
  );
}
