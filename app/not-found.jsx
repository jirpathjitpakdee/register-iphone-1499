import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#e2ecf7] px-4 text-center text-slate-900">
      <div>
        <p className="text-sm font-semibold tracking-[0.2em] text-blue-800">
          404
        </p>
        <h1 className="mt-3 text-3xl font-bold text-slate-950">
          ไม่พบหน้าที่ท่านต้องการ
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-slate-600">
          ลิงก์นี้อาจเปลี่ยนแปลงหรือไม่มีอยู่จริง
          กรุณากลับไปที่หน้าแคมเปญเพื่อเลือกข้อเสนอและลงทะเบียน
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center justify-center rounded-full bg-[#0f2e52] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#17406e]"
        >
          กลับไปหน้าแคมเปญ
        </Link>
      </div>
    </div>
  );
}
