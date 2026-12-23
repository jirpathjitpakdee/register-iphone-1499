import { NextResponse } from "next/server";
import { getCurrentStaff } from "@/lib/auth";
import { PROJECT_TAG } from "@/lib/project-tag";
import { getDocumentDownloadLinkForStaff } from "@/lib/registration-documents";
import { getClientIpFromHeaders } from "@/lib/request";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
  "Referrer-Policy": "no-referrer",
};

function errorResponse(status, message) {
  return NextResponse.json(
    { ok: false, message },
    { status, headers: NO_STORE_HEADERS },
  );
}

export async function GET(request, { params }) {
  const staff = await getCurrentStaff();
  if (!staff) {
    return errorResponse(401, "กรุณาเข้าสู่ระบบก่อน");
  }

  const { id } = await params;
  const result = await getDocumentDownloadLinkForStaff(id, {
    staff,
    ip: getClientIpFromHeaders(request.headers),
    projectTag: PROJECT_TAG,
  });
  if (!result.ok) {
    return errorResponse(result.status, result.message);
  }

  const response = NextResponse.redirect(result.downloadUrl, 302);
  response.headers.set("Cache-Control", NO_STORE_HEADERS["Cache-Control"]);
  response.headers.set("Referrer-Policy", NO_STORE_HEADERS["Referrer-Policy"]);
  return response;
}
