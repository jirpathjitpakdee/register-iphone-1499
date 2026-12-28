export const CAMPAIGN = {
  code: "IPHONE18-2026",
  name: "NEXT ETT iPhone 18 Series",
  periodLabel: "21 ธันวาคม 2569 – 31 มกราคม 2570",
  periodShort: "21 ธ.ค. 2569 – 31 ม.ค. 2570",
  callCenter: "02-0505-888",
  callCenterTel: "020505888",
  contactHours: "ทุกวันจันทร์-เสาร์ 09:00–18:30 น.",
  organizer: "NEXT ETT",
  contactEmail: "support@nextett.com",
  privacyEmail: "privacy@nextett.com",
  privacyVersion: "1.9",
  privacyEffectiveDate: "25 ธันวาคม 2569",
  termsVersion: "1.9",
};

export const INSTALLMENT_OPTIONS = [6, 12, 24];

export const BRANCH_OPTIONS = [
  "กรุงเทพฯ และปริมณฑล",
  "ภาคกลาง",
  "ภาคตะวันออกเฉียงเหนือ",
  "ภาคเหนือ",
  "ภาคใต้",
  "ปรึกษาเจ้าหน้าที่",
];

export const BRANDS = [
  {
    id: "iphone-256",
    name: "",
    displayName: "ความจุ 256GB",
    available: true,
    tagline: "ดาวน์ 0 บาท ผ่อนได้ 6 / 12 / 24 เดือน",
    image: "/campaign/promo-pro-max-burgundy-v2.webp",
    imageAlt: "ภาพแคมเปญ iPhone 18 Pro Max ความจุ 256GB ของ NEXT ETT",
    models: [
      {
        id: "iphone-promax-256",
        model: "iPhone 18 Pro Max 256GB",
        image: "/campaign/promo-pro-max-camera-v2.webp",
        imageAlt: "โปสเตอร์แคมเปญ iPhone 18 Pro Max ความจุ 256GB ของ NEXT ETT",
        badge: "ความจุ 256GB",
        summary:
          "iPhone 18 Pro Max ความจุ 256GB พร้อมข้อเสนอดาวน์ 0 บาท เลือกระยะเวลาผ่อนได้ 6 / 12 / 24 เดือน สำหรับผู้ที่ต้องการพื้นที่เก็บข้อมูลมาตรฐาน",
        storage: "256",
        downPayment: 0,
        installmentOptions: [
          { months: 6, offerCode: "IP256-D0-6", monthlyPrice: null, interestRate: 15 },
          { months: 12, offerCode: "IP256-D0-12", monthlyPrice: null, interestRate: 15 },
          { months: 24, offerCode: "IP256-D0-24", monthlyPrice: null, interestRate: 15 },
        ],
        packages: [
          {
            code: "NEXT-5G",
            name: "แพ็กเกจจริงใจ",
            description:
              "แพ็กเกจรายเดือนสำหรับข้อเสนอนี้ เจ้าหน้าที่จะอธิบายค่าบริการรายเดือนให้ทราบหลังผ่านการอนุมัติ ก่อนทำสัญญา",
          },
        ],
        highlights: [
          "ดาวน์ 0 บาท*",
          "ผ่อนได้ 6 / 12 / 24 เดือน*",
          "แจ้งค่างวดหลังอนุมัติ",
        ],
        footnote:
          "*เฉพาะผู้ที่ผ่านการอนุมัติ ระยะเวลาผ่อนและรายละเอียดเงื่อนไขเพิ่มเติมจะแจ้งให้ทราบผ่านช่องทางสาธารณะของ NEXT ETT",
      },
    ],
  },
  {
    id: "iphone-512",
    name: "",
    displayName: "ความจุ 512GB",
    available: true,
    tagline: "ดาวน์ 0 บาท ผ่อนได้ 6 / 12 / 24 เดือน",
    image: "/campaign/promo-pro-max-blue-v2.webp",
    imageAlt: "ภาพแคมเปญ iPhone 18 Pro Max ความจุ 512GB ของ NEXT ETT",
    models: [
      {
        id: "iphone-promax-512",
        model: "iPhone 18 Pro Max 512GB",
        image: "/campaign/promo-pro-max-burgundy-v2.webp",
        imageAlt: "โปสเตอร์แคมเปญ iPhone 18 Pro Max ความจุ 512GB ของ NEXT ETT",
        badge: "ความจุ 512GB",
        summary:
          "iPhone 18 Pro Max ความจุ 512GB สำหรับผู้ที่ต้องการพื้นที่เก็บข้อมูลมากขึ้น พร้อมข้อเสนอดาวน์ 0 บาท เลือกระยะเวลาผ่อนได้ 6 / 12 / 24 เดือน",
        storage: "512",
        downPayment: 0,
        installmentOptions: [
          { months: 6, offerCode: "IP512-D0-6", monthlyPrice: null, interestRate: 15 },
          { months: 12, offerCode: "IP512-D0-12", monthlyPrice: null, interestRate: 15 },
          { months: 24, offerCode: "IP512-D0-24", monthlyPrice: null, interestRate: 15 },
        ],
        packages: [
          {
            code: "NEXT-5G",
            name: "แพ็กเกจจริงใจ",
            description:
              "แพ็กเกจรายเดือนสำหรับข้อเสนอนี้ เจ้าหน้าที่จะอธิบายค่าบริการรายเดือนให้ทราบหลังผ่านการอนุมัติ ก่อนทำสัญญา",
          },
        ],
        highlights: [
          "ดาวน์ 0 บาท*",
          "ผ่อนได้ 6 / 12 / 24 เดือน*",
          "แจ้งค่างวดหลังอนุมัติ",
        ],
        footnote:
          "*เฉพาะผู้ที่ผ่านการอนุมัติ ระยะเวลาผ่อนและรายละเอียดเงื่อนไขเพิ่มเติมจะแจ้งให้ทราบผ่านช่องทางสาธารณะของ NEXT ETT",
      },
    ],
  },
];

export function getBrand(brandId) {
  return BRANDS.find((brand) => brand.id === brandId);
}

export function getAvailableModels() {
  return BRANDS.filter((brand) => brand.available).flatMap(
    (brand) => brand.models,
  );
}

export function getModelById(modelId) {
  for (const brand of BRANDS) {
    const model = brand.models.find((item) => item.id === modelId);
    if (model) return model;
  }
  return undefined;
}

export function getInstallmentOptions(model) {
  return Array.isArray(model?.installmentOptions)
    ? model.installmentOptions
    : [];
}

export function getInstallmentOption(model, months) {
  if (!Number.isInteger(months)) return undefined;
  return getInstallmentOptions(model).find(
    (option) => option.months === months,
  );
}

// Policy: do not preselect an installment term for the customer.
export function getDefaultInstallmentMonths() {
  return null;
}

// Models removed from the campaign. Old registrations may still reference
// them, so they are kept for display only and never accepted by the public API.
const RETIRED_MODEL_NAMES = {
  "iphone-256": "iPhone 18 Pro 256GB",
  "iphone-pro-512": "iPhone 18 Pro 512GB",
};

export function getModelDisplayName(modelId, fallback = modelId) {
  return (
    getModelById(modelId)?.model ?? RETIRED_MODEL_NAMES[modelId] ?? fallback
  );
}

export function getBrandDisplayName(brandId) {
  return getBrand(brandId)?.name ?? brandId;
}

export function getPackageName(packageCode) {
  for (const brand of BRANDS) {
    for (const model of brand.models) {
      const found = model.packages.find((pkg) => pkg.code === packageCode);
      if (found) return found.name;
    }
  }
  return packageCode;
}

export function findModelInBrand(brandId, modelId) {
  const brand = getBrand(brandId);
  if (!brand || !brand.available) return { brand, model: undefined };
  return {
    brand,
    model: brand.models.find((item) => item.id === modelId),
  };
}
