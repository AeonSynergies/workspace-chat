import { describe, it, expect, vi } from "vitest";
import express from "express";
import request from "supertest";
import { prisma } from "../lib/prisma.js";
import * as smsService from "../modules/sms/service.js";
import * as twilio from "../modules/sms/twilio.js";
import { smsWebhookRouter } from "../modules/sms/webhook.js";

// modules/sms/twilio.js is mocked in tests/setup.ts - sendSMS/sendMMS are
// vi.fn()s and validateWebhook always accepts.

let counter = 0;
function unique(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now()}-${counter}`;
}

async function setupExternalConversation(phone: string) {
  const workspace = await prisma.workspace.create({
    data: { name: "WS", slug: unique("ws"), color: "#1558D0", initials: "W" },
  });
  const contact = await prisma.contact.create({
    data: {
      workspaceId: workspace.id,
      name: "Ext Contact",
      phone,
      status: "contact",
      color: "#DC2626",
      initials: "EC",
    },
  });
  const conversation = await prisma.conversation.create({
    data: {
      workspaceId: workspace.id,
      contactId: contact.id,
      name: contact.name,
      type: "EXTERNAL",
      defaultChannel: "SMS",
      initials: contact.initials,
      color: contact.color,
      isExternal: true,
    },
  });
  return { workspace, contact, conversation };
}

function buildWebhookApp() {
  const app = express();
  app.use(express.urlencoded({ extended: false }));
  app.use("/webhooks/twilio", smsWebhookRouter);
  return app;
}

describe("sendMessageForConversation", () => {
  it("calls sendSMS with the conversation's resolved phone number and body", async () => {
    const { conversation } = await setupExternalConversation("+15551230000");
    const message = await prisma.message.create({
      data: { conversationId: conversation.id, channel: "SMS", text: "Hello there" },
    });

    await smsService.sendMessageForConversation(conversation.id, message.id, "Hello there");

    expect(twilio.sendSMS).toHaveBeenCalledWith("+15551230000", "Hello there", undefined);
  });

  it("marks the message FAILED when the Twilio call throws", async () => {
    const { conversation } = await setupExternalConversation("+15551230001");
    const message = await prisma.message.create({
      data: { conversationId: conversation.id, channel: "SMS", text: "will fail" },
    });
    vi.mocked(twilio.sendSMS).mockRejectedValueOnce(new Error("Twilio down"));

    await expect(
      smsService.sendMessageForConversation(conversation.id, message.id, "will fail"),
    ).rejects.toThrow("Twilio down");

    const updated = await prisma.message.findUnique({ where: { id: message.id } });
    expect(updated?.status).toBe("FAILED");
  });
});

describe("POST /webhooks/twilio/inbound", () => {
  it("creates a message record for the sending contact", async () => {
    // handleInbound resolves the single workspace in the database (see
    // modules/sms/service.ts defaultWorkspaceId) - the workspace must exist
    // before the webhook fires.
    await prisma.workspace.create({
      data: { name: "WS", slug: unique("ws"), color: "#000", initials: "W" },
    });

    const res = await request(buildWebhookApp())
      .post("/webhooks/twilio/inbound")
      .type("form")
      .set("X-Twilio-Signature", "test-signature")
      .send({ From: "+15559998888", Body: "hi there", NumMedia: "0" });

    expect(res.status).toBe(200);
    const message = await prisma.message.findFirst({ where: { text: "hi there" } });
    expect(message).not.toBeNull();
    expect(message?.channel).toBe("SMS");
  });

  it("rejects requests with no Twilio signature header", async () => {
    const res = await request(buildWebhookApp())
      .post("/webhooks/twilio/inbound")
      .send({ From: "+15559998888", Body: "hi", NumMedia: "0" });

    expect(res.status).toBe(403);
  });
});

describe("POST /webhooks/twilio/status", () => {
  it("updates the message status", async () => {
    const { conversation } = await setupExternalConversation("+15551230002");
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        channel: "SMS",
        text: "status test",
        status: "SENT",
      },
    });

    const res = await request(buildWebhookApp())
      .post(`/webhooks/twilio/status?messageId=${message.id}`)
      .type("form")
      .set("X-Twilio-Signature", "test-signature")
      .send({ MessageStatus: "delivered" });

    expect(res.status).toBe(204);
    const updated = await prisma.message.findUnique({ where: { id: message.id } });
    expect(updated?.status).toBe("DELIVERED");
  });
});
