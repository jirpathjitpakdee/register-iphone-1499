import { SITE_NAME, SITE_THEME_COLOR } from "@/lib/site";

export default function manifest() {
  return {
    name: `${SITE_NAME} | iPhone 18 Pro Max ดาวน์ 0 บาท`,
    short_name: SITE_NAME,
    description:
      "ลงทะเบียนจองสิทธิ์เพื่อขออนุมัติ iPhone 18 Pro Max พร้อมแพ็กเกจ ดาวน์ 0 บาท เลือกระยะเวลาผ่อนได้ 6 / 12 / 24 เดือน",
    lang: "th",
    start_url: "/",
    display: "browser",
    background_color: SITE_THEME_COLOR,
    theme_color: SITE_THEME_COLOR,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
