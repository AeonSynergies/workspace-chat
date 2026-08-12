// A tiny fixed-window limiter for call sites that aren't a plain Express
// route - modules/sms/router.ts's `send` procedure is a tRPC mutation, and
// express-rate-limit only wraps (req, res, next) middleware. In-memory and
// per-process: fine for this app's single backend instance, but note it
// would need a shared store (e.g. Redis) to hold a real limit across
// multiple replicas.
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// Returns true if the call is allowed (and counts it), false if `key` has
// already hit `limit` calls within the current `windowMs` window.
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}
