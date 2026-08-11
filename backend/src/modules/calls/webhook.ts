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
