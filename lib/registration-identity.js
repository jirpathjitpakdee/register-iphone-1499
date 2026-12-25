function normalizedOptional(value) {
  if (value === undefined || value === null) return null;
  const text = String(value);
  return text.length > 0 ? text : null;
}


export function submissionPayloadMatches(record, input) {
  if (!record || !input) return false;
  if (
    normalizedOptional(record.projectTag) &&
    normalizedOptional(input.projectTag) &&
    record.projectTag !== input.projectTag
  ) {
    return false;
  }
  return (
    record.fullName === input.fullName &&
    normalizedOptional(record.nationalId) ===
      normalizedOptional(input.nationalId) &&
    record.phone === input.phone &&
    normalizedOptional(record.email) === normalizedOptional(input.email) &&
    record.brand === input.brand &&
    record.model === input.model &&
    record.offerCode === input.offerCode &&
    record.packageCode === input.packageCode &&
    normalizedOptional(record.installmentMonths) ===
      normalizedOptional(input.installmentMonths) &&
    normalizedOptional(record.branch) === normalizedOptional(input.branch) &&
    normalizedOptional(record.source) === normalizedOptional(input.source) &&
    normalizedOptional(record.campaignCode) ===
      normalizedOptional(input.campaignCode) &&
    Boolean(record.marketingConsent) === Boolean(input.marketingConsent)
  );
}
