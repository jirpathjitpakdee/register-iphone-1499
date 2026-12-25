"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getRequestPublicOrigin } from "@/lib/host-policy";
import { PROJECT_TAG } from "@/lib/project-tag";
import { submitPublicRegistration } from "@/lib/registration-service";
import { getClientIp } from "@/lib/request";

function asString(value) {
  return typeof value === "string" ? value : "";
}

export async function submitRegistration(_prevState, formData) {
  const values = {
    fullName: asString(formData.get("fullName")),
    nationalId: asString(formData.get("nationalId")),
    phone: asString(formData.get("phone")),
    email: asString(formData.get("email")),
    brand: asString(formData.get("brand")),
    modelId: asString(formData.get("modelId")),
    packageCode: asString(formData.get("packageCode")),
    installmentMonths: formData.get("installmentMonths"),
    branch: asString(formData.get("branch")),
    privacyConsent: formData.get("privacyConsent") === "on",
    marketingConsent: formData.get("marketingConsent") === "on",
  };

  const ip = await getClientIp();
  const siteOrigin = getRequestPublicOrigin(await headers());
  const result = await submitPublicRegistration(
    {
      ...values,
      source: formData.get("source"),
      campaignCode: formData.get("campaignCode"),
      submissionKey: formData.get("submissionKey"),
      website: formData.get("website"),
      turnstileToken: formData.get("turnstileToken"),
      documentTokens: {
        idCard: formData.get("documentTokenIdCard"),
        statement: formData.get("documentTokenStatement"),
      },
      statementPassword: formData.get("statementPassword"),
    },
    { ip, siteOrigin, projectTag: PROJECT_TAG },
  );

  if (!result.ok) {
    return {
      status: "error",
      message: result.message,
      ...(result.code ? { code: result.code } : {}),
      ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
      values,
    };
  }

  if (result.status === "confirmed" && result.referenceCode) {
    redirect(
      `/success?ref=${encodeURIComponent(result.referenceCode)}&confirmed=1`,
    );
  }

  return {
    status: "pending_confirmation",
    message:
      "ส่งลิงก์ยืนยันไปยังอีเมลที่กรอกแล้ว กรุณาตรวจสอบกล่องจดหมายหรือโฟลเดอร์สแปม",
    values,
  };
}
