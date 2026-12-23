import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { sanitizeFileName } from "./registration-document-policy";
import { requireProjectTag } from "./project-tag";

const DEFAULT_PRESIGN_EXPIRES_SECONDS = 300;
const DEFAULT_DOWNLOAD_EXPIRES_SECONDS = 60;

function readEnv(env, name) {
  const value = env?.[name];
  return typeof value === "string" ? value.trim() : "";
}

function parseBoolean(value, fallback) {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return fallback;
}

export function getDocumentStorageConfig(env = process.env) {
  const bucket = readEnv(env, "S3_BUCKET");
  const accessKeyId = readEnv(env, "S3_ACCESS_KEY_ID");
  const secretAccessKey = readEnv(env, "S3_SECRET_ACCESS_KEY");
  const region = readEnv(env, "S3_REGION") || "us-east-1";
  const endpoint = readEnv(env, "S3_ENDPOINT") || undefined;
  if (!bucket || !accessKeyId || !secretAccessKey) return null;

  return {
    bucket,
    region,
    endpoint,
    accessKeyId,
    secretAccessKey,
    forcePathStyle: parseBoolean(
      env?.S3_FORCE_PATH_STYLE,
      Boolean(endpoint),
    ),
  };
}

export function isDocumentStorageConfigured(env = process.env) {
  return getDocumentStorageConfig(env) !== null;
}

const globalForStorage = globalThis;

function getStorageClient(env = process.env) {
  const config = getDocumentStorageConfig(env);
  if (!config) return null;

  const signature = [
    config.bucket,
    config.region,
    config.endpoint ?? "",
    config.forcePathStyle ? "1" : "0",
    config.accessKeyId,
    config.secretAccessKey,
  ].join("\u0000");

  if (
    globalForStorage.registrationS3Client &&
    globalForStorage.registrationS3Signature === signature
  ) {
    return {
      client: globalForStorage.registrationS3Client,
      bucket: config.bucket,
    };
  }

  const client = new S3Client({
    region: config.region,
    endpoint: config.endpoint,
    forcePathStyle: config.forcePathStyle,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: config.accessKeyId,
      secretAccessKey: config.secretAccessKey,
    },
  });
  globalForStorage.registrationS3Client = client;
  globalForStorage.registrationS3Signature = signature;
  return { client, bucket: config.bucket };
}

export async function createDocumentUploadUrl({
  objectKey,
  projectTag,
  mimeType,
  sizeBytes,
  type,
  uploadTokenHash,
  expiresInSeconds = DEFAULT_PRESIGN_EXPIRES_SECONDS,
  env = process.env,
}) {
  const storage = getStorageClient(env);
  if (!storage) return null;
  const tag = requireProjectTag(projectTag);

  const command = new PutObjectCommand({
    Bucket: storage.bucket,
    Key: objectKey,
    ContentType: mimeType,
    ContentLength: sizeBytes,
    Metadata: {
      "project-tag": tag,
      "doc-type": type,
      "upload-token": uploadTokenHash,
    },
  });
  const uploadUrl = await getSignedUrl(storage.client, command, {
    expiresIn: expiresInSeconds,
    unhoistableHeaders: new Set([
      "x-amz-meta-project-tag",
      "x-amz-meta-doc-type",
      "x-amz-meta-upload-token",
    ]),
  });

  return {
    uploadUrl,
    expiresInSeconds,
    headers: {
      "content-type": mimeType,
      "x-amz-meta-project-tag": tag,
      "x-amz-meta-doc-type": type,
      "x-amz-meta-upload-token": uploadTokenHash,
    },
  };
}

export async function putDocumentObject({
  objectKey,
  projectTag,
  mimeType,
  sizeBytes,
  type,
  uploadTokenHash,
  body,
  env = process.env,
}) {
  const storage = getStorageClient(env);
  if (!storage) return false;
  const tag = requireProjectTag(projectTag);
  await storage.client.send(
    new PutObjectCommand({
      Bucket: storage.bucket,
      Key: objectKey,
      ContentType: mimeType,
      ContentLength: sizeBytes,
      Metadata: {
        "project-tag": tag,
        "doc-type": type,
        "upload-token": uploadTokenHash,
      },
      Body: body,
    }),
  );
  return true;
}

function isNotFoundError(error) {
  if (!error || typeof error !== "object") return false;
  if (error.name === "NotFound" || error.name === "NoSuchKey") return true;
  return error.$metadata?.httpStatusCode === 404;
}

export async function headDocumentObject(objectKey, env = process.env) {
  const storage = getStorageClient(env);
  if (!storage) return null;
  try {
    const result = await storage.client.send(
      new HeadObjectCommand({
        Bucket: storage.bucket,
        Key: objectKey,
      }),
    );
    return {
      exists: true,
      contentLength: result.ContentLength ?? null,
      contentType: result.ContentType ?? null,
      metadata: result.Metadata ?? {},
    };
  } catch (error) {
    if (isNotFoundError(error)) return { exists: false };
    throw error;
  }
}

export async function readDocumentObjectPrefix(
  objectKey,
  length = 8192,
  env = process.env,
) {
  const storage = getStorageClient(env);
  if (!storage) return null;
  const safeLength = Math.max(1, Math.min(Number(length) || 8192, 64 * 1024));
  const result = await storage.client.send(
    new GetObjectCommand({
      Bucket: storage.bucket,
      Key: objectKey,
      Range: `bytes=0-${safeLength - 1}`,
    }),
  );
  const body = result.Body;
  if (!body) return new Uint8Array();
  if (typeof body.transformToByteArray === "function") {
    return body.transformToByteArray();
  }
  const chunks = [];
  for await (const chunk of body) {
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

export async function deleteDocumentObject(objectKey, env = process.env) {
  const storage = getStorageClient(env);
  if (!storage) return false;
  await storage.client.send(
    new DeleteObjectCommand({
      Bucket: storage.bucket,
      Key: objectKey,
    }),
  );
  return true;
}

function encodeRfc5987(value) {
  return encodeURIComponent(value).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function buildContentDisposition(fileName) {
  const safeName = sanitizeFileName(fileName || "document");
  const asciiFallback =
    safeName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") ||
    "document";
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeRfc5987(safeName)}`;
}

export async function createDocumentDownloadUrl({
  objectKey,
  fileName,
  mimeType,
  expiresInSeconds = DEFAULT_DOWNLOAD_EXPIRES_SECONDS,
  env = process.env,
}) {
  const storage = getStorageClient(env);
  if (!storage) return null;
  const command = new GetObjectCommand({
    Bucket: storage.bucket,
    Key: objectKey,
    ResponseContentDisposition: buildContentDisposition(fileName),
    ResponseContentType: mimeType || "application/octet-stream",
  });
  const downloadUrl = await getSignedUrl(storage.client, command, {
    expiresIn: expiresInSeconds,
  });
  return { downloadUrl, expiresInSeconds };
}
