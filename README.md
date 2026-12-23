# NEXT ETT — Landing ลงทะเบียนรับข้อเสนอสมาร์ทโฟนพร้อมแพ็กเกจ

เว็บแคมเปญสำหรับให้ลูกค้าเลือกเครื่องและแพ็กเกจที่เปิดลงทะเบียน กรอกข้อมูลติดต่อ
ส่งแบบฟอร์มเพื่อบันทึกลง PostgreSQL และมีระบบหลังบ้านสำหรับเจ้าหน้าที่ค้นหาและติดตามรายการย้อนหลัง

เอกสารแผนต้นฉบับอยู่ที่ [`../docs/landing-registration-plan.md`](../docs/landing-registration-plan.md)

## ฟีเจอร์ที่ทำแล้ว

### หน้าแคมเปญ (`/`)
- Hero, ข้อเสนอหลัก (ดาวน์ 0 บาท / ผ่อน 24 เดือน / เริ่ม 1,499 บาทต่อเดือน*), คำเตือนว่าไม่ใช่การอนุมัติหรือรับเครื่องทันที
- ปุ่ม "เริ่มลงทะเบียน" พาไปหน้าลงทะเบียน `/register`
- FAQ แบบ `<details>`, ประกาศความเป็นส่วนตัว `/privacy`, เงื่อนไข `/terms`
- Mobile-first, sticky CTA บนมือถือที่พาไป `/register`, รองรับ reduced motion, focus state และ label ภาษาไทย

### หน้าลงทะเบียน (`/register`)
- เลือกแบรนด์แบบสองคอลัมน์ (iPhone / Samsung) เรียงแนวตั้งบนมือถือ — Samsung แสดงสถานะยังไม่เปิดรับเพราะยังไม่มีข้อเสนอที่ยืนยัน
- เลือกรุ่น iPhone 18 Pro Max (256GB / 512GB) พร้อมภาพจาก `public/campaign/` และรายละเอียดแพ็กเกจ/ค่างวด/เงื่อนไข
- รองรับ deep link เช่น `/register?model=iphone-18-pro&source=qr&campaign=QR-JAN`
- สรุปข้อเสนอเหนือแบบฟอร์ม เปลี่ยนตัวเลือกได้
- ฟอร์มส่งข้อมูลผ่าน `POST /api/registrations` (public, ไม่ต้องล็อกอิน) แล้วพาไป `/success?ref=...` เมื่อสำเร็จ
- ฟอร์มเก็บเฉพาะ ชื่อ-นามสกุล, เบอร์โทร, รุ่น/ข้อเสนอ/แพ็กเกจ, พื้นที่สะดวก (ไม่บังคับ), ที่มา/รหัสแคมเปญ, ความยินยอมและเวลา
  - แยกความยินยอมที่จำเป็นออกจากความยินยอมการตลาด (ไม่เลือกไว้ล่วงหน้า)
  - validation ฝั่งเซิร์ฟเวอร์ด้วย Zod + ตรวจข้อเสนอจากแคตตาล็อกฝั่งเซิร์ฟเวอร์เท่านั้น
  - honeypot, rate limit, idempotency key (`submissionKey`) กันส่งซ้ำ
  - ไม่เก็บเลขบัตรประชาชน วันเกิด หรือข้อมูลทางการเงิน
- หน้าสำเร็จ `/success?ref=...` แสดงเลขอ้างอิงและขั้นตอนถัดไป (ไม่เปิดเผยข้อมูลส่วนบุคคล)
- Server Action เดิม (`submitRegistration`) ยังใช้ use case เดียวกันกับ API

### หลังบ้าน (admin subdomain)
- URL สาธารณะคือ admin subdomain: `http://admin.localhost:3000/`, `/login`, `/registrations/{id}` (rewrite ภายในไปที่ `/admin` เดิม) — ต้องเข้าสู่ระบบก่อนทุกหน้า — layout, data layer และ Server Action ตรวจสิทธิ์ซ้ำทุกจุด
- URL เดิม `/admin` บน public host redirect ไป admin subdomain (308 production / 307 development) โดยไม่เปลี่ยนสิทธิ์การเข้าถึง
- ค้นหาด้วยเลขอ้างอิง ชื่อ หรือเบอร์โทร (normalize เบอร์ก่อนค้นหา)
- กรองตามสถานะ แบรนด์ รุ่น แพ็กเกจ และช่วงวันที่ (อ้างอิงเวลาไทย) + แบ่งหน้า 20 รายการ
- ตาราง/การ์ดบนมือถือ: เลขอ้างอิง วันที่ ชื่อ เบอร์โทรแบบปิดบัง (`081-XXX-XX78`) แบรนด์/รุ่น แพ็กเกจ สถานะ
- หน้ารายละเอียด: ข้อมูลติดต่อเต็ม (สำหรับเจ้าหน้าที่) ข้อเสนอ ความยินยอม ที่มา และประวัติการเปลี่ยนสถานะ
- เปลี่ยนสถานะ `NEW`, `CONTACTED`, `CONFIRMED`, `CANCELLED` พร้อมหมายเหตุ (ไม่เกิน 300 ตัวอักษร)
  บันทึกผู้แก้ไขและเวลาลง `RegistrationStatusHistory` แบบ transaction พร้อมกันกับสถานะหลัก
- ไม่มี API สาธารณะสำหรับดึงข้อมูลรายการ

## เทคโนโลยี

- Next.js `16.5.3` (App Router, Server Actions, Cache Components + Partial Prefetching) — โปรเจกต์ใช้ JavaScript/JSX (`next.config.js`, `jsconfig.json`) ไม่ใช้ TypeScript
- React `19.3.1`, Tailwind CSS v4, ฟอนต์ Anuphan
- Prisma ORM `6.12.0` + `@prisma/adapter-pg` + PostgreSQL (Prisma Client จาก `@prisma/client`, เปิด `driverAdapters` preview feature ใน `prisma/schema.prisma`)
- Zod `4` สำหรับ validation

## SEO

- URL หลักและชื่อแบรนด์อยู่ที่ `lib/site.js` (`SITE_URL`, `SITE_NAME`, `BRAND_URL`) ส่วน metadata หน้าแรกอยู่ที่ `app/page.jsx`
- `app/robots.js` และ `app/sitemap.js` สร้าง `robots.txt` และ `sitemap.xml` จาก URL หลัก
- `app/components/structured-data.jsx` แสดง JSON-LD ขององค์กร เว็บไซต์ และ FAQ โดย FAQ ใช้ข้อมูลชุดเดียวกับที่แสดงบนหน้าแรก
- ไอคอนอยู่ใน `app/favicon.ico`, `app/icon.png`, `app/apple-icon.png` และ `public/icons/`; ภาพแชร์อยู่ที่ `app/opengraph-image.jpg`
- เมื่อเปลี่ยนโดเมน ให้แก้ `SITE_URL` และตรวจ canonical, robots, sitemap, JSON-LD และ Search Console ให้เป็นโดเมนใหม่ ส่วนการเปลี่ยนแคมเปญให้แก้ข้อมูลใน `lib/catalog.js`, metadata/FAQ ใน `app/page.jsx` และภาพที่เกี่ยวข้อง โดยไม่ใส่ราคา สต็อก หรือเงื่อนไขที่ยังไม่ยืนยัน
- เจ้าของเว็บไซต์ควรยืนยัน Domain property ใน Google Search Console, deploy เว็บไซต์, ส่ง `https://preip18pm.nextett.com/sitemap.xml`, ใช้ URL Inspection ขอจัดทำดัชนีหน้าแรก และติดตามรายงาน indexing/structured data หลังเผยแพร่

## การตั้งค่าเริ่มต้น

ต้องมี Node.js 22+ และ PostgreSQL (สำหรับรันคำสั่ง Prisma แนะนำ Bun 1.3+ ตาม `packageManager`)

1. ติดตั้ง dependencies
   ```bash
   bun install
   ```
2. คัดลอกไฟล์ตัวอย่าง environment แล้วแก้ค่าจริง **ห้าม commit ไฟล์ `.env`**
   ```bash
   cp .env.example .env
   ```
   ```env
   DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public"
   ```
3. สร้าง/อัปเดตตารางฐานข้อมูล
   - ฐานข้อมูลใหม่/เซิร์ฟเวอร์ staging-production: `bun run db:deploy`
   - ระหว่างพัฒนา (สร้าง migration ใหม่เมื่อแก้ schema): `bun run db:migrate`
4. สร้างบัญชีเจ้าหน้าที่ (อ่านค่า `STAFF_USERNAME`, `STAFF_PASSWORD`, `STAFF_NAME`, `STAFF_ROLE` จาก environment หรือ `.env`)
   ```bash
   bun run staff:create
   ```
   - `STAFF_ROLE` เป็น `STAFF` หรือ `ADMIN`
   - รหัสผ่านต้องยาวอย่างน้อย 12 ตัวอักษร และถูกเก็บเป็น scrypt hash
   - คำสั่งนี้เป็น upsert: รันซ้ำจะอัปเดตรหัสผ่าน/ชื่อ/บทบาทของ username เดิม
5. เริ่มเซิร์ฟเวอร์
   ```bash
   bun run dev
   ```
   เปิด `http://localhost:3000` และหลังบ้านที่ `http://admin.localhost:3000` (ใน dev, `/admin` บน `localhost:3000` จะ redirect ไป admin subdomain โดยอัตโนมัติ)

### คำสั่งที่มีให้

| คำสั่ง | หน้าที่ |
| --- | --- |
| `bun run dev` | เริ่ม dev server |
| `bun run build` | `prisma generate` + `next build` |
| `bun run start` | เริ่ม production server (ต้อง build ก่อน) |
| `bun run lint` | ESLint |
| `bun run db:generate` | สร้าง Prisma Client ไปที่ `node_modules/@prisma/client` (จาก `@prisma/client`) |
| `bun run db:migrate` | `prisma migrate dev` |
| `bun run db:deploy` | `prisma migrate deploy` (ใช้กับ staging/production) |
| `bun run staff:create` | สร้าง/อัปเดตบัญชีเจ้าหน้าที่จาก env |

> Prisma ORM v6.12.0 โหลด `.env` อัตโนมัติ และอ่าน connection string จาก `url = env("DATABASE_URL")` ใน `datasource` ของ `prisma/schema.prisma`
> ส่วน `@prisma/adapter-pg` ต้องเปิด `previewFeatures = ["driverAdapters"]` ใน generator `client`

## โครงสร้างไฟล์สำคัญ

```text
my-app/
├─ app/
│  ├─ layout.jsx                        Root layout + ฟอนต์/metadata
│  ├─ page.jsx                          หน้า Landing
│  ├─ api/registrations/route.js        POST /api/registrations (public create)
│  ├─ register/page.jsx                 หน้าเลือกรุ่น/แพ็กเกจและลงทะเบียน
│  ├─ success/page.jsx                  หน้าสำเร็จหลังส่งฟอร์ม
│  ├─ privacy/page.jsx                  ประกาศความเป็นส่วนตัว
│  ├─ terms/page.jsx                    เงื่อนไขและข้อกำหนด
│  ├─ actions/registration.js           Server Action ลงทะเบียน (ใช้ use case ร่วม)
│  ├─ actions/admin.js                  Server Actions login/logout/เปลี่ยนสถานะ
│  ├─ components/                       ส่วน UI ของหน้าแคมเปญ (JSX)
│  └─ admin/
│     ├─ login/                        หน้าเข้าสู่ระบบเจ้าหน้าที่
│     ├─ _components/                  StatusBadge
│     └─ (protected)/
│        ├─ layout.jsx                 ตรวจสิทธิ์ + header หลังบ้าน
│        ├─ page.jsx                   ค้นหา/กรอง/ตารางรายการ
│        └─ registrations/[id]/        รายละเอียด + ฟอร์มเปลี่ยนสถานะ + ประวัติ
├─ lib/
│  ├─ catalog.js                       แคตตาล็อกแบรนด์/รุ่น/แพ็กเกจ + ค่าแคมเปญ (แก้ที่นี่)
│  ├─ validation.js                    normalize เบอร์/ชื่อ + Zod schema
│  ├─ registration-service.js          Use case กลางของ public registration (Zod/catalog/rate limit/idempotency)
│  ├─ registrations.js                 Data access: สร้าง/ค้นหา/รายละเอียด/เปลี่ยนสถานะ
│  ├─ auth.js                          scrypt hash, session cookie, requireStaff
│  ├─ rate-limit.js                    in-memory fixed-window rate limiter
│  ├─ registration-form.js, admin-action-state.js
│  └─ status.js, format.js, request.js, db.js
├─ prisma/
│  ├─ schema.prisma
│  └─ migrations/
│     ├─ 20261221000000_init/
│     └─ 20261221010000_add_registration_submission_key/
├─ scripts/create-staff.js
├─ proxy.js                             host-based admin subdomain routing (rewrite/redirect)
├─ lib/host-policy.js                   host parsing/canonical policy (ใช้ร่วมกับ proxy และ server)
├─ lib/admin-urls.js                    สร้าง public admin URL ตาม host ของ request
├─ next.config.js
├─ jsconfig.json                        path alias `@/*` → `./*`
├─ eslint.config.mjs
└─ .env.example
```

## โมเดลข้อมูล (Prisma/PostgreSQL)

- **`Registration`** (`registrations`)
  - `id` (cuid), `referenceCode` (unique, `REG-YYYYMMDD-XXXXXX` ตามเวลาไทย), `submissionKey` (unique, กันส่งซ้ำ)
  - `fullName`, `phone` (normalize เป็น `0XXXXXXXXX`), `brand`, `model`, `offerCode`, `packageCode`, `packageName`
  - snapshot ข้อเสนอ: `monthlyPrice`, `downPayment`, `installmentMonths` (หน่วยบาท/เดือน) และ `storage`, `color` (เผื่ออนาคต)
  - `branch`, `source`, `campaignCode`, `status`
  - `consentVersion`, `consentedAt`, `marketingConsent`, `marketingConsentedAt`
  - `createdAt`, `updatedAt`
  - index: `createdAt`, `status`, `phone`, `brand`, `model`, `packageCode`
  - ไม่บังคับ unique ที่ `phone` ตามแผน (ลูกค้าอาจลงทะเบียนหลายรุ่น/หลายแคมเปญ)
- **`RegistrationStatusHistory`** (`registration_status_history`)
  - `registrationId` (cascade), `oldStatus`, `newStatus`, `changedById`/`changedByName`, `note`, `createdAt`
  - สร้างรายการสถานะเริ่มต้น `NEW` พร้อมกับ `Registration` ใน transaction เดียวกัน
- **`StaffUser`** (`staff_users`) — `username` unique, `name`, `passwordHash` (scrypt), `role` (`STAFF`/`ADMIN`), `active`
- **`StaffSession`** (`staff_sessions`) — เก็บ SHA-256 hash ของ token, `expiresAt` (8 ชั่วโมง), ผูกกับ `StaffUser`

## Public Registration API

`POST /api/registrations` — สร้างรายการลงทะเบียนโดยไม่ต้องล็อกอิน (public create only; อ่าน/แก้ไขข้อมูลลูกค้ายังต้องเป็นเจ้าหน้าที่ที่ผ่าน `requireStaff()` เท่านั้น)

- รับเฉพาะ `Content-Type: application/json` ขนาดไม่เกิน 16 KB และไม่เก็บ unknown fields
- ตรวจ `Origin` ถ้ามี header (ต้องตรงกับ host ของ request หรือ `PUBLIC_CANONICAL_HOST`) เพื่อลด cross-site abuse; client ที่ไม่ใช่ browser เช่น curl ไม่ส่ง `Origin` จึงเรียกได้
- ฟิลด์ที่รับ: `fullName`, `phone`, `brand`, `modelId`, `packageCode`, `branch` (ไม่บังคับ), `privacyConsent`, `marketingConsent` (ไม่บังคับ ค่าเริ่มต้น `false`), `source`, `campaignCode`, `submissionKey` (ไม่บังคับ แต่แนะนำ; `[A-Za-z0-9_-]{8,64}`), `website` (honeypot ต้องเว้นว่าง)
- เซิร์ฟเวอร์ตรวจรุ่น/แพ็กเกจ/ราคาจาก `lib/catalog.js` เท่านั้น แล้วบันทึก snapshot, `consentVersion`, เวลายินยอม, สถานะ `NEW` และประวัติสถานะเริ่มต้นใน transaction เดียว
- `submissionKey` เดิมให้ผลลัพธ์เดิมโดยไม่สร้างรายการซ้ำ

| Status | Response | ความหมาย |
| --- | --- | --- |
| `201` | `{ ok: true, referenceCode }` | สร้างรายการใหม่สำเร็จ |
| `200` | `{ ok: true, referenceCode }` | `submissionKey` เดิม ได้รายการเดิม |
| `400` | `{ ok: false, message }` | body/content-type/ขนาดไม่ถูกต้อง หรือ honeypot ถูกกรอก |
| `403` | `{ ok: false, message }` | `Origin` ไม่ได้รับอนุญาต |
| `405` | — | method อื่นนอกจาก `POST` (Next.js ตอบอัตโนมัติ) |
| `422` | `{ ok: false, message, fieldErrors? }` | ข้อมูลไม่ผ่าน validation หรือข้อเสนอไม่อยู่ในแคตตาล็อกปัจจุบัน |
| `429` | `{ ok: false, message }` + `Retry-After` | เกิน rate limit (5 ครั้ง/10 นาที/IP) |
| `500` | `{ ok: false, message }` | บันทึกไม่ได้ (รวมถึง `DATABASE_URL` ไม่มี/DB ล่ม) — ไม่มี PII หรือ connection string ใน response/log |

รูปแบบ request ตัวอย่าง:

```json
{
  "fullName": "สมชาย ใจดี",
  "phone": "081-234-5678",
  "brand": "iphone",
  "modelId": "iphone-18-pro",
  "packageCode": "NEXT-5G-1499",
  "branch": "กรุงเทพฯ และปริมณฑล",
  "privacyConsent": true,
  "marketingConsent": false,
  "source": "qr",
  "campaignCode": "QR-JAN",
  "submissionKey": "1b62ff85-c646-4550-b2b0-5a5a08a311cb",
  "website": ""
}
```

> Rate limiter ปัจจุบันเป็น in-memory ต่อ process — หาก deploy หลาย instance ต้องใช้ shared store (เช่น Redis) หรือ sticky routing ก่อนเปิดใช้จริง

## ความปลอดภัยและความเป็นส่วนตัว

- รหัสผ่านเจ้าหน้าที่เก็บเป็น scrypt hash + per-user salt, ตรวจด้วย `timingSafeEqual` และทำเวลาเทียบเคียงเมื่อไม่พบ username
- Session token สุ่ม 32 bytes, เก็บเฉพาะ hash ในฐานข้อมูล, คุกกี้ `HttpOnly`, `SameSite=Lax`, `Secure` ใน production, อายุ 8 ชั่วโมง
- ตรวจสิทธิ์ใน `requireStaff()` ที่ layout และใน data-access functions (`listRegistrations`, `getRegistrationDetail`) รวมถึงทุก Server Action
- รายการทั่วไปปิดบังเบอร์โทร; หน้ารายละเอียดแสดงเบอร์เต็มเฉพาะเจ้าหน้าที่ที่ล็อกอินแล้ว
- Server Action ตรวจ validation และค้นข้อเสนอ/ราคาจาก `lib/catalog.js` ฝั่งเซิร์ฟเวอร์ ไม่เชื่อ hidden fields
- API และ Server Action ใช้ use case กลาง `lib/registration-service.js` ร่วมกัน ไม่มีกฎ validation/rate limit สองชุด
- ไม่บันทึกชื่อ เบอร์โทร หรือ error ดิบของฐานข้อมูลลง log — log เฉพาะ errorId/รหัส error (ปิด Prisma error log ใน `lib/db.js`)
- Rate limit: ลงทะเบียน 5 ครั้ง/10 นาที/IP และ login 8 ครั้ง/10 นาที/IP+username (in-memory ต่อ process)
- `TRUST_PROXY_HEADERS=false` ใช้เมื่อไม่ต้องการให้เชื่อ `X-Forwarded-For`/`X-Real-IP` (ค่าเริ่มต้นคือเชื่อ headers สำหรับ reverse proxy ที่ตั้งค่าถูกต้อง)
- idempotency: `submissionKey` ถูกสร้างฝั่งเซิร์ฟเวอร์ต่อการโหลดหน้า กันการกดส่งซ้ำ/เน็ตกระตุก
- Security headers พื้นฐานใน `next.config.js` (nosniff, frame deny, referrer policy, permissions policy)
- ประกาศความเป็นส่วนตัวและเงื่อนไขภาษาไทยพร้อมลิงก์จากฟอร์ม/ส่วนท้าย

## ข้อมูลที่ต้องยืนยันก่อนเปิดใช้จริง

ค่าธุรกิจทั้งหมดรวมอยู่ที่ `lib/catalog.js` และหน้าเอกสารกฎหมาย โดยเตรียมจากแผนและ artwork เพื่อการพัฒนา ต้องให้เจ้าของแคมเปญ/ฝ่ายกฎหมายยืนยันก่อนเผยแพร่:

1. ราคา `1,499 บาท/เดือน`, เงื่อนไข `ดาวน์ 0 บาท`, `ผ่อน 24 เดือน` ใช้กับรุ่น/แพ็กเกจใดจริง และมีค่าใช้จ่ายอื่นหรือดอกเบี้ย/ค่าธรรมเนียมใด
2. ชื่อ/รหัสแพ็กเกจ รายละเอียดค่าบริการรายเดือน ระยะสัญญา และเงื่อนไขยกเลิก (ปัจจุบันเป็นข้อเสนอเดียว `NEXT-5G-1499`)
3. ช่วงเวลาแคมเปญ `21 ธ.ค. 2569 – 31 ม.ค. 2570` และ SLA/เวลาติดต่อกลับ `2 วันทำการ / 09:00–20:00 น.`
4. อีเมลติดต่อ `care@nextett.example` และ `privacy@nextett.example` เป็น placeholder ต้องเปลี่ยนเป็นช่องทางจริง
5. ชื่อนิติบุคคลผู้ควบคุมข้อมูล/ผู้จัดแคมเปญ ตราเอกสาร และข้อความกฎหมาย/ประกาศความเป็นส่วนตัว (ต้องผ่านการตรวจจากผู้รับผิดชอบ PDPA/กฎหมาย)
6. สิทธิ์การใช้ภาพโปรโมชันทั้งหมดใน `public/campaign/`
7. รายการพื้นที่/สาขาที่รองรับ และข้อเสนอ Samsung (ยังไม่เปิดรับในโค้ดนี้)
8. นโยบายการเก็บรักษา/ลบข้อมูลจริง และนโยบายการสมัครซ้ำ (ปัจจุบันไม่ unique ที่เบอร์โทร)
9. (part C) ข้อเท็จจริงที่ยังไม่ทราบและต้องยืนยันก่อนเผยแพร่เพิ่มเติม: ค่าใช้จ่ายที่ต้องชำระเมื่อรับเครื่องและค่าจัดส่ง (แจ้งหลังอนุมัติ ก่อนลงนาม) จำนวนเงินยกเลิกสัญญาก่อนกำหนด (ยังไม่กำหนด ระบุในสัญญา ห้ามใส่สูตรหรือตัวเลขในหน้าเว็บจนกว่าจะยืนยัน) การรับประกัน และข้อมูลนิติบุคคลที่จดทะเบียน (ชื่อบริษัทภาษาไทย เลขทะเบียนนิติบุคคล ที่อยู่) ยืนยันแล้ว: คู่สัญญาคือ NEXT ETT และกรรมสิทธิ์ในเครื่องเป็นของลูกค้าเมื่อครบสัญญา

## ข้อจำกัดที่ยังไม่ทำ (ตามลำดับถัดไปในแผน)

- Export CSV และการจำกัดสิทธิ์/บันทึกการใช้งานสำหรับ export
- ย้าย `DeviceOffer`/`PackageOffer` จาก static catalog ไปเป็นตารางฐานข้อมูล (ยังไม่จำเป็นสำหรับ MVP)
- ระบบจัดการบัญชีเจ้าหน้าที่/รีเซ็ตรหัสผ่าน/Roles ละเอียด (มี field `role` และ `active` รองรับแล้ว)
- แชร์ rate-limit store กลาง (Redis) สำหรับ deployment หลาย instance
- การส่งอีเมล/SMS แจ้งเตือนลูกค้าหรือเจ้าหน้าที่

## Admin subdomain

รายละเอียดแผนและการตัดสินใจอยู่ใน [`docs/admin-subdomain-plan.md`](docs/admin-subdomain-plan.md)

| Environment | Public URL | Internal route |
| --- | --- | --- |
| Development | `http://admin.localhost:3000/` | `/admin` |
| Development | `http://admin.localhost:3000/login` | `/admin/login` |
| Development | `http://admin.localhost:3000/registrations/{id}` | `/admin/registrations/{id}` |
| Production | `https://<ADMIN_CANONICAL_HOST>/` | `/admin` |

- `proxy.js` rewrite เฉพาะ admin host และปล่อย `/_next/*`, favicon และไฟล์ static ผ่านตามปกติ
- `http://localhost:3000` ยังเป็น public site ตามเดิม; `/admin` และ `/admin/login` บน public host จะ redirect ไป admin host
- ค่าเริ่มต้น development: `ADMIN_CANONICAL_HOST=admin.localhost` (ใช้ port ของ request เช่น 3000) โดยไม่ต้องตั้ง env
- production ต้องตั้ง `ADMIN_CANONICAL_HOST` (เช่น `admin.example.com`, ไม่มี protocol/path) หากไม่ตั้ง แอปจะไม่เปิด host routing และ `/admin` เดิมยังใช้งานได้
- ไม่ต้องตั้ง `allowedDevOrigins` สำหรับ `admin.localhost` เพราะ Next.js `16.5.3` อนุญาต `**.localhost` อยู่แล้ว
- Session cookie ยังเป็น host-only (`Path=/` ไม่มี `Domain`) ดังนั้นหลังย้ายไป admin subdomain ต้องเข้าสู่ระบบใหม่บน host นั้น

| Environment variable | ค่า | หน้าที่ |
| --- | --- | --- |
| `ADMIN_CANONICAL_HOST` | เช่น `admin.example.com` | hostname ของ admin subdomain (ไม่รวม protocol/path; ใส่ port ได้ถ้าจำเป็น) |
| `ADMIN_ALIAS_HOSTS` | เช่น `old-admin.example.com,old-admin.example.org` | host เก่าที่จะ redirect ไป canonical host โดยคง path/query |
| `PUBLIC_CANONICAL_HOST` | เช่น `example.com` (ไม่บังคับ) | ใช้สร้างลิงก์กลับหน้าแคมเปญจาก admin host; ถ้าไม่ตั้งจะอนุมานจาก `admin.` นำหน้า `ADMIN_CANONICAL_HOST` |

หมายเหตุ:
- Windows ไม่ resolve `*.localhost` ระดับ OS; browser ตระกูล Chromium/Firefox resolve เอง ส่วน `curl` ต้องใช้ `--resolve` หรือส่ง `Host: admin.localhost:3000`
- Reverse proxy/CDN ต้องส่ง `Host` (หรือ `X-Forwarded-Host`) และ `X-Forwarded-Proto` ที่เชื่อถือได้ (proxy ควร overwrite ค่าเหล่านี้จาก client) รวมถึง `X-Forwarded-For` สำหรับ rate limit
- ถ้า proxy ส่ง `X-Forwarded-Host` เป็น hostname สาธารณะ Next.js จะตรวจ CSRF ของ Server Actions ผ่านโดยไม่ต้องตั้ง `allowedOrigins`; หาก proxy ส่ง host ภายในแทน ให้ตั้ง `experimental.serverActions.allowedOrigins` เฉพาะ host สาธารณะนั้น

## Deployment checklist

- ตั้ง `ADMIN_CANONICAL_HOST` และ (ถ้ามี host เก่า) `ADMIN_ALIAS_HOSTS` แยกตาม environment; ตั้ง DNS record และ TLS certificate สำหรับ admin subdomain
- ตรวจว่า preview/staging hostname ไม่อยู่ใน `ADMIN_CANONICAL_HOST`/`ADMIN_ALIAS_HOSTS` ของ production โดยไม่ตั้งใจ
- ตั้ง `DATABASE_URL` แยก development/staging/production ไม่เก็บ credential ใน repo
- สำรองฐานข้อมูลก่อน `prisma migrate deploy` ทุกครั้งที่มี migration ใหม่ แล้วรัน `bun run db:deploy` ก่อนเปิด traffic ที่ใช้ schema ใหม่
- รัน `bun run build` ใน CI/CD (จะ generate Prisma Client ให้อัตโนมัติ)
- อยู่หลัง HTTPS/reverse proxy ที่ overwrite `Host`, `X-Forwarded-Proto`, `X-Forwarded-For` และ `X-Real-IP` จาก client (อย่าใช้ค่าที่ client ส่งมาโดยตรง) เพื่อให้ rate limit, `Secure` cookie และ origin check ทำงานเหมาะสม; ตั้ง `PUBLIC_CANONICAL_HOST` เป็น hostname สาธารณะของหน้าแคมเปญ
- หากไม่ต้องการให้เชื่อ forwarded IP headers (เช่น expose โดยตรงหรือไม่มี proxy ที่ควบคุมได้) ให้ตั้ง `TRUST_PROXY_HEADERS=false`
- ตรวจ `Content-Type`/ขนาด body (16 KB) และ `Origin` ของ `POST /api/registrations`; endpoint นี้ไม่ใช้ session และไม่คืนข้อมูลลูกค้า
- จำกัดสิทธิ์เครื่องมือที่เข้าถึงฐานข้อมูลหลังบ้าน และตรวจ log/alert ตามนโยบายองค์กร
- รายละเอียด checklist สำหรับการเปิดใช้งานจริงอยู่ใน [`docs/registration-production-launch.md`](docs/registration-production-launch.md)
