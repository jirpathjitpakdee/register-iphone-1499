// Server-side project partition tag for this app.
// Never accept this value from client payloads, query strings, source or campaignCode.
export const PROJECT_TAG = "register-iphone-1499";
export const LEGACY_PROJECT_TAG = "legacy-unclassified";

export const PROJECT_TAG_VALUES = Object.freeze([
  "register-iphone",
  "register-iphone-1499",
  LEGACY_PROJECT_TAG,
]);

export function isValidProjectTag(value) {
  return typeof value === "string" && PROJECT_TAG_VALUES.includes(value);
}

export function requireProjectTag(value) {
  if (!isValidProjectTag(value)) {
    const error = new Error("PROJECT_TAG_REQUIRED");
    error.name = "ProjectTagError";
    throw error;
  }
  return value;
}

export function resolveProjectTag(value) {
  if (value === undefined || value === null) return PROJECT_TAG;
  return requireProjectTag(value);
}

