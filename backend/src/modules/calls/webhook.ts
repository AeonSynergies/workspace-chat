// Twilio calls these as plain webhooks (form-encoded POST), mounted at
// /webhooks/twilio/voice by server.ts - same pattern as modules/sms/webhook.ts.
import { Router, type Request } from "express";
import { validateWebhook } from "../sms/twilio.js";
import { generateTwiML } from "./twilio-voice.js";
import * as callsService from "./service.js";

export const voiceWebhookRouter = Router();

function fullUrl(req: Request): string {
  return `${req.protocol}://${req.get("host")}${req.originalUrl}`;
}

function isValidTwilioRequest(req: Request): boolean {
  const signature = req.header("X-Twilio-Signature");
  if (!signature) return false;
  return validateWebhook(signature, fullUrl(req), req.body as Record<string, string>);
}

/**
 * @openapi
 * /webhooks/twilio/voice:
 *   post:
 *     summary: Twilio inbound voice call webhook
 *     description: Requires a valid `X-Twilio-Signature` header.
 *     tags: [Webhooks]
 *     requestBody:
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               CallSid: { type: string }
 *               From: { type: string }
 *               To: { type: string }
 *     responses:
 *       200:
 *         description: TwiML greeting response.
 *       403:
 *         description: Missing or invalid Twilio signature.
 */
voiceWebhookRouter.post("/", async (req, res) => {
  if (!isValidTwilioRequest(req)) {
    res.status(403).send("Invalid Twilio signature");
    return;
  }

  const { CallSid, From, To } = req.body as { CallSid?: string; From?: string; To?: string };
  if (!CallSid || !From || !To) {
    res.status(400).send("Missing CallSid/From/To");
    return;
  }

  const twiml = await callsService.handleInboundVoiceCall(CallSid, From, To);
  res.type("text/xml").send(twiml);
});

// This is the TwiML App's "Voice Request URL" (configured against
// TWILIO_TWIML_APP_SID in the Twilio console) - Twilio calls it whenever the
// frontend's Device SDK places an outbound call (see useCall.startPhoneCall
// -> lib/twilio-voice.ts makeCall() -> Device.connect({ params: { To } })),
// forwarding whatever params connect() was given. This is what actually
// puts the browser's mic/speaker on one leg and the dialed number on the
// other - distinct from calls.initiate's server-only REST call below.
/**
 * @openapi
 * /webhooks/twilio/voice/app:
 *   post:
 *     summary: TwiML App Voice Request URL for outbound Voice SDK calls
 *     description: Requires a valid `X-Twilio-Signature` header. Configured against TWILIO_TWIML_APP_SID in the Twilio console.
 *     tags: [Webhooks]
 *     requestBody:
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               To: { type: string }
 *     responses:
 *       200:
 *         description: TwiML dialing `To` from TWILIO_CALLER_ID.
 *       403:
 *         description: Missing or invalid Twilio signature.
 */
voiceWebhookRouter.post("/app", async (req, res) => {
  if (!isValidTwilioRequest(req)) {
    res.status(403).send("Invalid Twilio signature");
    return;
  }

  const { To } = req.body as { To?: string };
  if (!To) {
    res.status(400).send("Missing To");
    return;
  }

  res.type("text/xml").send(generateTwiML(To));
});

/**
 * @openapi
 * /webhooks/twilio/voice/status:
 *   post:
 *     summary: Twilio call status callback
 *     description: Requires a valid `X-Twilio-Signature` header.
 *     tags: [Webhooks]
 *     requestBody:
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               CallSid: { type: string }
 *               CallStatus: { type: string }
 *               CallDuration: { type: string }
 *     responses:
 *       204:
 *         description: Call status recorded.
 *       403:
 *         description: Missing or invalid Twilio signature.
 */
voiceWebhookRouter.post("/status", async (req, res) => {
  if (!isValidTwilioRequest(req)) {
    res.status(403).send("Invalid Twilio signature");
    return;
  }

  const { CallSid, CallStatus, CallDuration } = req.body as {
    CallSid?: string;
    CallStatus?: string;
    CallDuration?: string;
  };
  if (!CallSid || !CallStatus) {
    res.status(400).send("Missing CallSid/CallStatus");
    return;
  }

  await callsService.handleCallStatus(
    CallSid,
    CallStatus,
    CallDuration ? Number(CallDuration) : undefined,
  );
  res.status(204).send();
});

/**
 * @openapi
 * /webhooks/twilio/voice/recording:
 *   post:
 *     summary: Twilio call recording ready callback
 *     description: Requires a valid `X-Twilio-Signature` header.
 *     tags: [Webhooks]
 *     requestBody:
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               CallSid: { type: string }
 *               RecordingUrl: { type: string }
 *     responses:
 *       204:
 *         description: Recording re-hosted and attached to the Call row.
 *       403:
 *         description: Missing or invalid Twilio signature.
 */
voiceWebhookRouter.post("/recording", async (req, res) => {
  if (!isValidTwilioRequest(req)) {
    res.status(403).send("Invalid Twilio signature");
    return;
  }

  const { CallSid, RecordingUrl } = req.body as { CallSid?: string; RecordingUrl?: string };
  if (!CallSid || !RecordingUrl) {
    res.status(400).send("Missing CallSid/RecordingUrl");
    return;
  }

  await callsService.saveRecording(CallSid, RecordingUrl);
  res.status(204).send();
});
