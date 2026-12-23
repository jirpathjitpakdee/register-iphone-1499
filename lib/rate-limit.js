const globalForRateLimit = globalThis;

function getBuckets() {
  if (!globalForRateLimit.registrationRateBuckets) {
    globalForRateLimit.registrationRateBuckets = new Map();
  }
  return globalForRateLimit.registrationRateBuckets;
}


export function checkRateLimit(key, limit, windowMs) {
  const buckets = getBuckets();
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [bucketKey, value] of buckets) {
        if (value.resetAt <= now) buckets.delete(bucketKey);
      }
    }
    return { allowed: true, retryAfterSeconds: 0, remaining: limit - 1 };
  }

  if (bucket.count >= limit) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
      remaining: 0,
    };
  }

  bucket.count += 1;
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, limit - bucket.count),
  };
}

export function resetRateLimitForTests() {
  getBuckets().clear();
}
