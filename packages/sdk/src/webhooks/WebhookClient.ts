// Helper for a HOST APP's OWN backend to verify inbound webhooks that
// workspace-chat's backend sends it. This is a receiving/verification
// helper only — outbound delivery already happens server-side in
// workspace-chat's backend and is out of scope here.
//
// Unlike the rest of this package (which runs in a browser host page),
// webhook verification runs on the HOST APP'S SERVER (see the Express
// example in the README) — so it's safe, and simplest, to use Node's
// built-in `node:crypto` here rather than the async-only Web Crypto API.
// That also matches the synchronous boolean signature below.
import { createHmac, timingSafeEqual } from "node:crypto";

// Signing contract (already implemented server-side): the request carries
// header `x-workspace-signature: sha256=<hex HMAC-SHA256 of the raw JSON
// body, keyed by the integration's webhookSecret>` and
// `x-workspace-event: <event name>`.

export type WorkspaceWebhookEvent =
  "message.created" | "sms.sent" | "sms.received" | "contact.created" | "conversation.created";

export type WorkspaceWebhookPayload = {
  event: WorkspaceWebhookEvent;
  payload: unknown;
  deliveredAt: string;
};

/**
 * Recomputes `HMAC-SHA256(secret, rawBody)` and compares it against the
 * `sha256=<hex>` value in `signatureHeader` (`x-workspace-signature`) using
 * a constant-time comparison (`crypto.timingSafeEqual`), so a timing attack
 * can't be used to guess the correct signature byte-by-byte.
 *
 * `rawBody` must be the exact raw request body string the signature was
 * computed over — not a re-serialized/parsed copy, since
 * `JSON.stringify(JSON.parse(x))` is not guaranteed to equal `x` byte for
 * byte (key order, whitespace, number formatting). In Express, this means
 * verifying against `req.rawBody`/a raw-body middleware, not `req.body`
 * after JSON parsing — see the README for a full example.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  secret: string,
): boolean {
  const prefix = "sha256=";
  if (!signatureHeader || !signatureHeader.startsWith(prefix)) return false;

  const provided = signatureHeader.slice(prefix.length).trim().toLowerCase();
  if (provided.length === 0 || provided.length % 2 !== 0) return false;

  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");

  const expectedBuf = Buffer.from(expected, "hex");
  const providedBuf = Buffer.from(provided, "hex");
  // Guard length mismatch before timingSafeEqual, which throws (rather than
  // returning false) when its two buffers differ in length.
  if (expectedBuf.length !== providedBuf.length) return false;

  return timingSafeEqual(expectedBuf, providedBuf);
}
