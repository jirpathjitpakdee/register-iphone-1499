import assert from "node:assert/strict";
import test from "node:test";
import { buildSmtpFrom, resolveMailConfig } from "../lib/send-mail.js";

const base = { SMTP_EMAIL: "user@example.com", SMTP_PASSWORD: "x" };
const fromOf = (extra) => buildSmtpFrom(resolveMailConfig({ ...base, ...extra }).smtp.from);
const expected = { name: "NEXT ETT", address: "user@example.com" };

test("SMTP_FROM empty uses the SMTP username", () => {
  assert.deepEqual(fromOf({}), expected);
});

test("bare address", () => {
  assert.deepEqual(fromOf({ SMTP_FROM: "noreply@example.com" }), {
    name: "NEXT ETT",
    address: "noreply@example.com",
  });
});

test("Name <address> gives no nested brackets", () => {
  assert.deepEqual(fromOf({ SMTP_FROM: "Some Name <noreply@example.com>" }), {
    name: "NEXT ETT",
    address: "noreply@example.com",
  });
});

test("quoted display name with a comma gives the plain address", () => {
  assert.deepEqual(fromOf({ SMTP_FROM: '"Some, Name" <noreply@example.com>' }), {
    name: "NEXT ETT",
    address: "noreply@example.com",
  });
});

test("name only falls back to the SMTP username", () => {
  assert.deepEqual(fromOf({ SMTP_FROM: "Some Name" }), expected);
});

test("name only without username gives no address", () => {
  assert.equal(buildSmtpFrom("Some Name"), undefined);
});
