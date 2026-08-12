import twilio from "twilio";

let client: ReturnType<typeof twilio> | undefined;

export function initTwilio(): ReturnType<typeof twilio> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) throw new Error("Twilio credentials are not configured");
  client ??= twilio(sid, token);
  return client;
}

function fromNumber(): string {
  const from = process.env.TWILIO_PHONE_NUMBER;
  if (!from) throw new Error("TWILIO_PHONE_NUMBER is not configured");
  return from;
}

export async function sendSMS(
  to: string,
  body: string,
  statusCallback?: string,
): Promise<{ sid: string }> {
  const formattedTo = formatPhoneNumber(to);
  assertE164(formattedTo);
  const message = await initTwilio().messages.create({
    to: formattedTo,
    from: fromNumber(),
    body,
    ...(statusCallback ? { statusCallback } : {}),
  });
  return { sid: message.sid };
}

export async function sendMMS(
  to: string,
  body: string,
  mediaUrl: string,
  statusCallback?: string,
): Promise<{ sid: string }> {
  const formattedTo = formatPhoneNumber(to);
  assertE164(formattedTo);
  const message = await initTwilio().messages.create({
    to: formattedTo,
    from: fromNumber(),
    body,
    mediaUrl: [mediaUrl],
    ...(statusCallback ? { statusCallback } : {}),
  });
  return { sid: message.sid };
}

// Verifies the `X-Twilio-Signature` header Twilio sends on every webhook
// request, so /webhooks/twilio/* can't be spoofed by a third party who
// doesn't know TWILIO_AUTH_TOKEN.
export function validateWebhook(
  signature: string,
  url: string,
  params: Record<string, string>,
): boolean {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return false;
  return twilio.validateRequest(token, signature, url, params);
}

// Normalises to E.164: assumes a bare 10-digit number is US/Canada (+1),
// otherwise trusts the caller supplied a country code.
export function formatPhoneNumber(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  return digits.length === 10 ? `+1${digits}` : `+${digits}`;
}

const E164_PATTERN = /^\+[1-9]\d{1,14}$/;

export function isE164(phone: string): boolean {
  return E164_PATTERN.test(phone);
}

// Guards every outbound Twilio call (sendSMS/sendMMS above) against a
// malformed number reaching the API - formatPhoneNumber best-effort
// normalises common input shapes, but garbage in (letters, too few/many
// digits) comes out as garbage that still isn't a valid E.164 number.
function assertE164(phone: string): void {
  if (!isE164(phone)) {
    throw new Error(`Invalid phone number, expected E.164 format: ${phone}`);
  }
}
