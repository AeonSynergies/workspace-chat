// Twilio calls this as a plain webhook (form-encoded POST, XML response),
// so it's a REST route rather than a tRPC procedure — mounted directly by
// server.ts.
import { Router } from "express";
import * as smsService from "./service.js";

export const smsWebhookRouter = Router();

smsWebhookRouter.post("/webhook", async (req, res) => {
  const { From, To, Body } = req.body as { From?: string; To?: string; Body?: string };
  if (!From || !To || !Body) {
    res.status(400).send("Missing From/To/Body");
    return;
  }
  await smsService.receiveInboundSms({ from: From, to: To, body: Body });
  res.type("text/xml").send("<Response></Response>");
});
