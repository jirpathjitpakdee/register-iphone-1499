import { Anuphan } from "next/font/google";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const anuphan = Anuphan({
  subsets: ["thai", "latin"],
  variable: "--font-anuphan",
  display: "swap",
});

const DEFAULT_TITLE =
  "iPhone 18 Pro Max ดาวน์ 0 บาท ผ่อนได้ 6 / 12 / 24 เดือน | NEXT ETT";
const DEFAULT_DESCRIPTION =
  "ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ iPhone 18 Pro Max ความจุ 256GB และ 512GB พร้อมแพ็กเกจ ดาวน์ 0 บาท เลือกระยะเวลาผ่อนได้ 6 / 12 / 24 เดือน จำกัด 99 เครื่อง ตามเงื่อนไขที่กำหนด";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: DEFAULT_TITLE, template: "%s | NEXT ETT" },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "th_TH",
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#e2ecf7",
};

export default function RootLayout({ children }) {
  return (
    <html lang="th" className={anuphan.variable}>
      <body className="min-h-screen bg-[#e2ecf7] font-sans text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
