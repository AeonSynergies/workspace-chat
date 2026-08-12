// Twilio calls these as plain webhooks (form-encoded POST), so they're REST
// routes rather than tRPC procedures - mounted directly by server.ts.
import { Router, type Request } from "express";
import { prisma } from "../../lib/prisma.js";
import { validateWebhook } from "./twilio.js";
import * as smsService from "./service.js";
import { getSocketServer, conversationRoom } from "../../lib/socket.js";

export const smsWebhookRouter = Router();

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
 * /webhooks/twilio/inbound:
 *   post:
 *     summary: Twilio SMS/MMS inbound message webhook
 *     description: Requires a valid `X-Twilio-Signature` header (see modules/sms/twilio.ts validateWebhook).
 *     tags: [Webhooks]
 *     requestBody:
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               From: { type: string }
 *               Body: { type: string }
 *               NumMedia: { type: string }
 *     responses:
 *       200:
 *         description: Empty TwiML acknowledging receipt (no auto-reply).
 *       403:
 *         description: Missing or invalid Twilio signature.
 */
smsWebhookRouter.post("/inbound", async (req, res) => {
  if (!isValidTwilioRequest(req)) {
    res.status(403).send("Invalid Twilio signature");
    return;
  }

  const { From, Body, NumMedia } = req.body as {
    From?: string;
    Body?: string;
    NumMedia?: string;
  };
  if (!From) {
    res.status(400).send("Missing From");
    return;
  }

  const mediaCount = Number(NumMedia ?? "0");
  const mediaUrls: string[] = [];
  for (let i = 0; i < mediaCount; i++) {
    const url = (req.body as Record<string, string | undefined>)[`MediaUrl${i}`];
    if (url) mediaUrls.push(url);
  }

  await smsService.handleInbound(From, Body ?? "", mediaUrls);

  // No auto-reply: an empty TwiML response tells Twilio we handled it
  // without texting anything back.
  res.type("text/xml").send("<Response></Response>");
});

/**
 * @openapi
 * /webhooks/twilio/status:
 *   post:
 *     summary: Twilio SMS delivery status callback
 *     description: Requires a valid `X-Twilio-Signature` header. `messageId` is passed as a query param (see statusCallbackUrl in modules/sms/service.ts).
 *     tags: [Webhooks]
 *     parameters:
 *       - in: query
 *         name: messageId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             type: object
 *             properties:
 *               MessageStatus: { type: string, enum: [sent, delivered, failed, undelivered] }
 *     responses:
 *       204:
 *         description: Status recorded (or ignored, for a non-terminal status).
 *       403:
 *         description: Missing or invalid Twilio signature.
 */
smsWebhookRouter.post("/status", async (req, res) => {
  if (!isValidTwilioRequest(req)) {
    res.status(403).send("Invalid Twilio signature");
    return;
  }

  const { messageId } = req.query as { messageId?: string };
  const { MessageStatus } = req.body as { MessageStatus?: string };
  if (!messageId || !MessageStatus) {
    res.status(400).send("Missing messageId or MessageStatus");
    return;
  }

  const status = mapTwilioStatus(MessageStatus);
  if (status) {
    const message = await prisma.message
      .update({
        where: { id: messageId },
        data: { status },
        include: { author: true, attachments: true, reactions: true },
      })
      .catch(() => null);
    if (message) {
      getSocketServer()
        .to(conversationRoom(message.conversationId))
        .emit("message:updated", message);
    }
  }

  res.status(204).send();
});

function mapTwilioStatus(twilioStatus: string): "SENT" | "DELIVERED" | "FAILED" | null {
  switch (twilioStatus) {
    case "sent":
      return "SENT";
    case "delivered":
      return "DELIVERED";
    case "failed":
    case "undelivered":
      return "FAILED";
    default:
      // queued/sending/accepted etc. - not a terminal state worth persisting.
      return null;
  }
}
