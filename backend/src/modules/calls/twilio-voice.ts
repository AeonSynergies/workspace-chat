import twilio from "twilio";
import { formatPhoneNumber } from "../sms/twilio.js";

const { AccessToken } = twilio.jwt;
const { VoiceGrant } = AccessToken;
const { VoiceResponse } = twilio.twiml;

let client: ReturnType<typeof twilio> | undefined;

export function initVoice(): ReturnType<typeof twilio> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) throw new Error("Twilio credentials are not configured");
  client ??= twilio(sid, token);
  return client;
}

const ACCESS_TOKEN_TTL_SECONDS = 3600;

// Consumed by the frontend's @twilio/voice-sdk Device (lib/twilio-voice.ts).
// Voice access tokens are signed with an API Key (not the account auth
// token) per Twilio's security model, so this needs two more env vars than
// the account-level TWILIO_ACCOUNT_SID/TWILIO_AUTH_TOKEN Phase 4 already
// configured - TWILIO_API_KEY_SID/TWILIO_API_KEY_SECRET, added here.
export function generateAccessToken(userId: string, workspaceId: string): string {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const apiKeySid = process.env.TWILIO_API_KEY_SID;
  const apiKeySecret = process.env.TWILIO_API_KEY_SECRET;
  const twimlAppSid = process.env.TWILIO_TWIML_APP_SID;
  if (!accountSid || !apiKeySid || !apiKeySecret || !twimlAppSid) {
    throw new Error("Twilio Voice access token is not fully configured");
  }

  const token = new AccessToken(accountSid, apiKeySid, apiKeySecret, {
    identity: userId,
    ttl: ACCESS_TOKEN_TTL_SECONDS,
  });
  token.addGrant(
    new VoiceGrant({
      outgoingApplicationSid: twimlAppSid,
      outgoingApplicationParams: { workspaceId },
      incomingAllow: true,
    }),
  );
  return token.toJwt();
}

// Returned to Twilio when the Voice SDK Device places an outbound call
// (the TwiML App's Voice URL) - dials the requested number from our caller
// ID so the callee sees the workspace's number, not the caller's identity.
export function generateTwiML(to: string): string {
  const callerId = process.env.TWILIO_CALLER_ID;
  if (!callerId) throw new Error("TWILIO_CALLER_ID is not configured");
  const response = new VoiceResponse();
  response.dial({ callerId }, formatPhoneNumber(to));
  return response.toString();
}

// Inbound calls never bridge into a chat conversation - voice calls aren't
// a reachable endpoint for one - so this just acknowledges the caller (by
// name if handleInboundVoiceCall matched one) while the Call row it created
// carries the real record of who called and which conversation, if any,
// it was matched to.
export function generateInboundTwiML(callerName?: string): string {
  const response = new VoiceResponse();
  response.say(
    callerName ? `Hi ${callerName}, thanks for calling.` : "Thanks for calling. We'll be in touch.",
  );
  return response.toString();
}

export async function recordCall(callSid: string): Promise<void> {
  await initVoice().calls(callSid).recordings.create();
}

export async function endCall(callSid: string): Promise<void> {
  await initVoice().calls(callSid).update({ status: "completed" });
}
