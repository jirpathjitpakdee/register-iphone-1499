import { isIP } from "node:net";
import nodemailer from "nodemailer";
import { CAMPAIGN } from "./catalog.js";
import { formatThaiDateTime } from "./format.js";

const DEFAULT_SMTP_HOST = "smtp.gmail.com";
const DEFAULT_SMTP_PORT = 465;
const RESEND_ENDPOINT = "https://api.resend.com/emails";

const RETRYABLE_SMTP_CODES = new Set([
  "ECONNECTION",
  "ESOCKET",
  "ETIMEDOUT",
  "ETIMEOUT",
  "ECONNREFUSED",
  "ECONNRESET",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "ENOTFOUND",
  "EAI_AGAIN",
  "EPIPE",
]);

function readEnv(env, name) {
  const value = env?.[name];
  return typeof value === "string" ? value.trim() : "";
}

function parseBoolean(value) {
  const normalized = String(value ?? "")
    .trim()
    .toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) return true;
  if (["0", "false", "no", "off"].includes(normalized)) return false;
  return null;
}

function parsePort(value) {
  const raw = String(value ?? "").trim();
  if (!/^\d{1,5}$/.test(raw)) return null;
  const port = Number(raw);
  return port >= 1 && port <= 65535 ? port : null;
}

function unquote(value) {
  const text = String(value ?? "").trim();
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
    return text.slice(1, -1).replace(/\\(["\\])/g, "$1");
  }
  return text;
}

function formatSender(displayName, address) {
  const name = String(displayName ?? "").trim();
  if (!name) return address;

  const safeName = /[()<>@,;:\\".[\]]/.test(name)
    ? `"${name.replace(/["\\]/g, "\\$&")}"`
    : name;
  return `${safeName} <${address}>`;
}

function normalizeSender(value, username) {
  const raw = String(value ?? "").trim();
  if (!raw) return username;

  const angleMatch = raw.match(/^(.*?)\s*<([^<>]*)>\s*$/);
  if (angleMatch) {
    let name = angleMatch[1].trim();
    let address = angleMatch[2].trim();

    if (!name && /\s/.test(address)) {
      const parts = address.split(/\s+/);
      address = parts.pop();
      name = parts.join(" ");
    }

    if (address.includes("@") && !/\s/.test(address)) {
      return formatSender(unquote(name), address);
    }
  }

  if (raw.includes("@") && !/\s/.test(raw)) return raw;
  return username ? formatSender(unquote(raw), username) : raw;
}

export function resolveMailConfig(env = process.env) {
  const configuredPort = parsePort(readEnv(env, "SMTP_PORT"));
  const port = configuredPort ?? DEFAULT_SMTP_PORT;
  const secureOverride = parseBoolean(readEnv(env, "SMTP_SECURE"));
  const requireTlsOverride = parseBoolean(readEnv(env, "SMTP_REQUIRE_TLS"));
  const username = readEnv(env, "SMTP_EMAIL");
  const configuredFrom = readEnv(env, "SMTP_FROM") || readEnv(env, "MAIL_FROM");
  const from = normalizeSender(configuredFrom, username);

  return {
    smtp: {
      host: readEnv(env, "SMTP_HOST") || DEFAULT_SMTP_HOST,
      port,
      secure: secureOverride ?? port === 465,
      requireTLS: requireTlsOverride ?? false,
      username,
      password: readEnv(env, "SMTP_PASSWORD"),
      from,
      replyTo: readEnv(env, "MAIL_REPLY_TO") || undefined,
    },
    resend: {
      apiKey: readEnv(env, "RESEND_API_KEY"),
      from: readEnv(env, "RESEND_FROM") || from,
      replyTo: readEnv(env, "MAIL_REPLY_TO") || undefined,
    },
  };
}

function isSmtpReady(smtp) {
  return Boolean(smtp.username && smtp.password && smtp.from && smtp.host);
}

function isResendReady(resend) {
  return Boolean(resend.apiKey && resend.from);
}

export function isMailConfigured(env = process.env) {
  const config = resolveMailConfig(env);
  return isResendReady(config.resend) || isSmtpReady(config.smtp);
}

export function getSmtpAttempts(smtp) {
  const attempts = [{ port: smtp.port, secure: smtp.secure }];
  const fallbackPort = smtp.port === 587 ? 465 : 587;
  attempts.push({ port: fallbackPort, secure: fallbackPort === 465 });
  return attempts;
}

function isRetryableSmtpError(error) {
  if (!error || typeof error !== "object") return false;
  const code = typeof error.code === "string" ? error.code : "";
  if (RETRYABLE_SMTP_CODES.has(code)) return true;
  return (
    typeof error.errno === "string" && RETRYABLE_SMTP_CODES.has(error.errno)
  );
}

function buildSmtpTransportOptions(smtp, attempt) {
  const options = {
    host: smtp.host,
    port: attempt.port,
    secure: attempt.secure,
    requireTLS: attempt.secure ? false : smtp.requireTLS,
    auth: {
      user: smtp.username,
      pass: smtp.password,
    },
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 15_000,
    tls: {
      minVersion: "TLSv1.2",
    },
  };

  if (!isIP(smtp.host)) {
    options.tls.servername = smtp.host;
  }
  return options;
}

export function buildSmtpFrom(from) {
  const raw = String(from ?? "").trim();
  const match = raw.match(/<([^<>]*)>\s*$/);
  const address = (match ? match[1] : raw).trim();
  if (!address.includes("@") || /\s/.test(address)) return undefined;
  return { name: "NEXT ETT", address };
}

async function sendViaSmtp(smtp, message) {
  const attempts = getSmtpAttempts(smtp);
  let lastError = null;

  for (let index = 0; index < attempts.length; index += 1) {
    const attempt = attempts[index];
    try {
      const transport = nodemailer.createTransport(
        buildSmtpTransportOptions(smtp, attempt),
      );
      return await transport.sendMail({
        from: buildSmtpFrom(smtp.from) ?? smtp.from,
        to: message.to,
        replyTo: message.replyTo ?? smtp.replyTo,
        subject: message.subject,
        html: message.html,
        text: message.text,
      });
    } catch (error) {
      lastError = error;
      if (index === attempts.length - 1 || !isRetryableSmtpError(error)) {
        throw error;
      }
    }
  }

  throw lastError;
}

async function sendViaResend(resend, message) {
  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${resend.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: resend.from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...((message.replyTo ?? resend.replyTo)
        ? { reply_to: message.replyTo ?? resend.replyTo }
        : {}),
    }),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const error = new Error("RESEND_SEND_FAILED");
    error.name = "ResendSendError";
    error.responseCode = response.status;
    error.code = "ERESEND";
    throw error;
  }

  return response.json().catch(() => ({}));
}

export async function sendMail({ to, subject, html, text, replyTo }, env) {
  const config = resolveMailConfig(env);
  const message = { to, subject, html, text, replyTo };

  if (isResendReady(config.resend)) {
    try {
      return await sendViaResend(config.resend, message);
    } catch (error) {
      if (!isSmtpReady(config.smtp)) throw error;
      // Fall back to SMTP when both providers are configured.
    }
  }

  if (!isSmtpReady(config.smtp)) {
    const error = new Error("MAIL_NOT_CONFIGURED");
    error.name = "MailNotConfiguredError";
    throw error;
  }

  return sendViaSmtp(config.smtp, message);
}

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildRegistrationConfirmationEmail({ confirmUrl, expiresAt }) {
  const expiryText = formatThaiDateTime(expiresAt);
  const safeUrl = escapeHtml(confirmUrl);
  const safeOrganizer = escapeHtml(CAMPAIGN.organizer);
  const subject = `ยืนยันอีเมลเพื่อลงทะเบียนจองสิทธิ์กับ ${CAMPAIGN.organizer}`;

  const text = [
    `เรียน ผู้ลงทะเบียน`,
    ``,
    `มีคำขอลงทะเบียนจองสิทธิ์ในแคมเปญ ${CAMPAIGN.organizer} โดยใช้อีเมลนี้`,
    `กรุณาเปิดลิงก์ด้านล่างภายใน 30 นาทีเพื่อยืนยันอีเมล:`,
    confirmUrl,
    ``,
    `ลิงก์นี้ใช้ได้ครั้งเดียว และหมดอายุเวลา ${expiryText} (เวลาประเทศไทย)`,
    `นับสิทธิ์ตามลำดับผู้ที่ยืนยันอีเมลก่อนและผ่านเงื่อนไข จนครบ 99 เครื่อง รายการที่ยังไม่ยืนยันอีเมลจะไม่ถูกนับและไม่ถูกนำไปพิจารณา (ต้องผ่านเงื่อนไขด้วย)`,
    `หากท่านไม่ได้เป็นผู้ส่งคำขอนี้ ไม่ต้องดำเนินการใด ๆ และสามารถเพิกเฉยต่ออีเมลฉบับนี้ได้`,
    ``,
    `อีเมลนี้ส่งโดยอัตโนมัติจากระบบแคมเปญ ${CAMPAIGN.organizer}`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="th">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(subject)}</title>
  </head>
  <body style="margin:0;padding:24px;background-color:#e2ecf7;font-family:Tahoma,Arial,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#ffffff;border:1px solid #c6d9ec;border-radius:16px;">
      <tr>
        <td style="padding:28px 24px;">
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#1d4ed8;font-weight:bold;">${safeOrganizer}</p>
          <h1 style="margin:0 0 16px;font-size:22px;line-height:1.35;color:#020617;">ยืนยันอีเมล</h1>
          <p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#334155;">
            มีคำขอลงทะเบียนจองสิทธิ์ในแคมเปญ ${safeOrganizer} โดยใช้อีเมลนี้
            กรุณากดปุ่มด้านล่างเพื่อยืนยันอีเมลและลงทะเบียนให้เสร็จสมบูรณ์
          </p>
          <p style="margin:24px 0;text-align:center;">
            <a href="${safeUrl}" style="display:inline-block;padding:14px 24px;border-radius:999px;background-color:#0f2e52;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;">ยืนยันอีเมล</a>
          </p>
          <p style="margin:0 0 12px;font-size:13px;line-height:1.7;color:#475569;">
            หากปุ่มด้านบนไม่ทำงาน ให้คัดลอกลิงก์นี้ไปเปิดในเบราว์เซอร์:
            <br />
            <a href="${safeUrl}" style="color:#1d4ed8;word-break:break-all;">${safeUrl}</a>
          </p>
          <p style="margin:0 0 12px;font-size:13px;line-height:1.7;color:#475569;">
            ลิงก์นี้ใช้ได้ครั้งเดียว และหมดอายุภายใน <strong>30 นาที</strong> คือเวลา ${escapeHtml(expiryText)} (เวลาประเทศไทย)
          </p>
          <p style="margin:0 0 12px;font-size:13px;line-height:1.7;color:#475569;">
            นับสิทธิ์ตามลำดับผู้ที่ยืนยันอีเมลก่อนและผ่านเงื่อนไข จนครบ 99 เครื่อง รายการที่ยังไม่ยืนยันอีเมลจะไม่ถูกนับและไม่ถูกนำไปพิจารณา (ต้องผ่านเงื่อนไขด้วย)
          </p>
          <p style="margin:0;font-size:12px;line-height:1.7;color:#64748b;">
            หากท่านไม่ได้เป็นผู้ส่งคำขอนี้ ไม่ต้องดำเนินการใด ๆ และสามารถเพิกเฉยต่ออีเมลฉบับนี้ได้
            อีเมลนี้ส่งโดยอัตโนมัติจากระบบแคมเปญ ${safeOrganizer}
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { subject, text, html };
}

export async function sendRegistrationConfirmationEmail({
  to,
  confirmUrl,
  expiresAt,
}) {
  if (!isMailConfigured()) {
    const error = new Error("MAIL_NOT_CONFIGURED");
    error.name = "MailNotConfiguredError";
    throw error;
  }
  const { subject, text, html } = buildRegistrationConfirmationEmail({
    confirmUrl,
    expiresAt,
  });
  return sendMail({ to, subject, html, text });
}

export default sendMail;
