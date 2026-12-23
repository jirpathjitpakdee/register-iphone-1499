import {
  resolveDocumentMimeType,
  validateDocumentSelection,
} from "./registration-document-policy";

export class DocumentUploadError extends Error {
  constructor(message) {
    super(message);
    this.name = "DocumentUploadError";
  }
}

export class DocumentUploadCancelledError extends Error {
  constructor() {
    super("UPLOAD_CANCELLED");
    this.name = "DocumentUploadCancelledError";
  }
}

async function requestUploadUrl({ type, file, mimeType }) {
  let response;
  try {
    response = await fetch("/api/registration-documents/presign", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        type,
        fileName: file.name,
        mimeType,
        size: file.size,
      }),
      credentials: "same-origin",
      cache: "no-store",
    });
  } catch {
    throw new DocumentUploadError(
      "ไม่สามารถเชื่อมต่อระบบอัปโหลดเอกสารได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง",
    );
  }

  let result = null;
  try {
    result = await response.json();
  } catch {
    result = null;
  }
  if (
    !response.ok ||
    result?.ok !== true ||
    typeof result.uploadUrl !== "string" ||
    typeof result.uploadToken !== "string"
  ) {
    throw new DocumentUploadError(
      typeof result?.message === "string" && result.message
        ? result.message
        : "ไม่สามารถเริ่มอัปโหลดเอกสารได้ กรุณาลองใหม่อีกครั้ง",
    );
  }
  return result;
}

function uploadFileToStorage({ uploadUrl, headers, file, onProgress, onXhr }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    onXhr?.(xhr);
    xhr.open("PUT", uploadUrl, true);
    if (headers && typeof headers === "object" && !Array.isArray(headers)) {
      for (const [name, value] of Object.entries(headers)) {
        if (typeof value === "string" && value) {
          xhr.setRequestHeader(name, value);
        }
      }
    }
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      const percent = Math.min(
        100,
        Math.max(0, Math.round((event.loaded / event.total) * 100)),
      );
      onProgress?.(percent);
    };
    xhr.onload = () => {
      onXhr?.(null);
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
        return;
      }
      reject(
        new DocumentUploadError(
          "อัปโหลดไฟล์ไปยังพื้นที่จัดเก็บไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
        ),
      );
    };
    xhr.onerror = () => {
      onXhr?.(null);
      reject(
        new DocumentUploadError(
          "อัปโหลดไฟล์ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง",
        ),
      );
    };
    xhr.onabort = () => {
      onXhr?.(null);
      reject(new DocumentUploadCancelledError());
    };
    xhr.send(file);
  });
}

function uploadFileViaServer({ uploadToken, file, onProgress, onXhr }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    onXhr?.(xhr);
    xhr.open("POST", "/api/registration-documents/upload", true);
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      const percent = Math.min(
        100,
        Math.max(0, Math.round((event.loaded / event.total) * 100)),
      );
      onProgress?.(percent);
    };
    xhr.onload = () => {
      onXhr?.(null);
      let result = null;
      try {
        result = JSON.parse(xhr.responseText);
      } catch {
        result = null;
      }
      if (
        xhr.status >= 200 &&
        xhr.status < 300 &&
        result?.ok === true
      ) {
        resolve();
        return;
      }
      reject(
        new DocumentUploadError(
          typeof result?.message === "string" && result.message
            ? result.message
            : "อัปโหลดไฟล์ไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
        ),
      );
    };
    xhr.onerror = () => {
      onXhr?.(null);
      reject(
        new DocumentUploadError(
          "อัปโหลดไฟล์ไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ตแล้วลองอีกครั้ง",
        ),
      );
    };
    xhr.onabort = () => {
      onXhr?.(null);
      reject(new DocumentUploadCancelledError());
    };
    const formData = new FormData();
    formData.append("token", uploadToken);
    formData.append("file", file, file.name);
    xhr.send(formData);
  });
}

export async function uploadRegistrationDocument({
  type,
  file,
  onProgress,
  onXhr,
}) {
  const selection = validateDocumentSelection(type, {
    fileName: file?.name,
    size: file?.size,
  });
  if (!selection.ok) throw new DocumentUploadError(selection.message);

  const mimeType = resolveDocumentMimeType(type, file.name);
  if (!mimeType) {
    throw new DocumentUploadError("ชนิดไฟล์ไม่ถูกต้อง");
  }

  const result = await requestUploadUrl({ type, file, mimeType });
  onProgress?.(0);
  try {
    await uploadFileToStorage({
      uploadUrl: result.uploadUrl,
      headers: result.headers,
      file,
      onProgress,
      onXhr,
    });
  } catch (error) {
    if (error instanceof DocumentUploadCancelledError) throw error;
    onProgress?.(0);
    await uploadFileViaServer({
      uploadToken: result.uploadToken,
      file,
      onProgress,
      onXhr,
    });
  }
  onProgress?.(100);
  return { uploadToken: result.uploadToken, expiresAt: result.expiresAt };
}
