import { randomUUID } from "node:crypto";
import { prisma } from "../../lib/prisma.js";
import type { CallLifecycleStatus, Prisma } from "@prisma/client";
import { initVoice, generateInboundTwiML } from "./twilio-voice.js";
import { getSocketServer, conversationRoom, userRoom } from "../../lib/socket.js";
import { createCallRecord } from "../messages/service.js";
import { createNotification } from "../notifications/service.js";
import { uploadFile } from "../../lib/storage.js";
import { logger } from "../../lib/logger.js";

function statusCallbackUrl(): string | undefined {
  const base = process.env.BACKEND_URL;
  if (!base) return undefined;
  return `${base.replace(/\/$/, "")}/webhooks/twilio/voice/status`;
}

// Places a server-initiated call to `to` and tracks it as a Call row from
// the moment it's dialed - handleCallStatus (fed by the /voice/status
// webhook) is what updates this row as the call actually progresses.
//
// This is a *different* call path from the browser Voice SDK flow
// (useCall.startPhoneCall -> twilio-voice.ts makeCall() -> Device.connect()):
// that one puts the browser's mic/speaker on one leg and `to` on the other,
// via the TwiML App's Voice Request URL (see webhook.ts's "/app" route,
// which is what actually calls generateTwiML). This one has no browser leg
// at all - Twilio just dials `to` and plays a short message - so it's only
// useful for a "ring this number" utility, not a two-way call for the
// current user. Kept distinct rather than trying to bridge the two, since
// bridging a REST-created leg with a Device SDK leg needs a shared
// Conference room this signature has no way to express.
export async function initiatePhoneCall(
  from: string,
  to: string,
  conversationId: string,
): Promise<string> {
  const call = await prisma.call.create({
    data: {
      conversationId,
      fromNumber: from,
      toNumber: to,
      direction: "OUTBOUND",
      status: "INITIATED",
    },
  });

  const created = await initVoice().calls.create({
    to,
    from,
    twiml: "<Response><Say>Connecting your call.</Say></Response>",
    statusCallback: statusCallbackUrl(),
    statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
  });

  await prisma.call.update({
    where: { id: call.id },
    data: { callSid: created.sid, status: "RINGING" },
  });

  logger.info("Phone call initiated", { callId: call.id, conversationId, direction: "OUTBOUND" });

  getSocketServer()
    .to(conversationRoom(conversationId))
    .emit("call:updated", { callId: call.id, status: "RINGING" });

  return created.sid;
}

// Maps Twilio's CallStatus values onto our lifecycle enum. Twilio reports an
// unanswered call as "completed" (or "no-answer") with ~0s duration rather
// than a distinct status, so a 0-duration "completed" is normalised to
// MISSED here rather than showing as a real completed call.
function normalizeStatus(twilioStatus: string, duration?: number): CallLifecycleStatus {
  switch (twilioStatus) {
    case "initiated":
      return "INITIATED";
    case "ringing":
      return "RINGING";
    case "in-progress":
    case "answered":
      return "IN_PROGRESS";
    case "completed":
      return duration && duration > 0 ? "COMPLETED" : "MISSED";
    case "no-answer":
      return "MISSED";
    case "busy":
    case "failed":
    case "canceled":
      return "FAILED";
    default:
      return "INITIATED";
  }
}

export async function handleCallStatus(
  callSid: string,
  twilioStatus: string,
  duration?: number,
): Promise<void> {
  const call = await prisma.call.findUnique({ where: { callSid } });
  if (!call) return;

  const status = normalizeStatus(twilioStatus, duration);
  const updated = await prisma.call.update({
    where: { id: call.id },
    data: { status, duration: duration ?? call.duration },
  });

  if (status === "COMPLETED" || status === "MISSED" || status === "FAILED") {
    logger.info("Phone call ended", { callId: call.id, status, duration: updated.duration });
  }

  if (!call.conversationId) return;

  getSocketServer()
    .to(conversationRoom(call.conversationId))
    .emit("call:updated", { callId: call.id, status, duration: updated.duration });

  if (status === "COMPLETED") {
    await createCallRecord(call.conversationId, {
      callKind: "PHONE",
      status: "COMPLETED",
      duration: updated.duration ?? 0,
      startedAt: call.createdAt,
    });
  } else if (status === "MISSED" || status === "FAILED") {
    await createCallRecord(call.conversationId, {
      callKind: "PHONE",
      status: status === "MISSED" ? "MISSED" : "FAILED",
      startedAt: call.createdAt,
    });
    if (status === "MISSED") await notifyMissedCall(call.conversationId, call.fromNumber);
  }
}

async function notifyMissedCall(conversationId: string, fromNumber: string | null): Promise<void> {
  const members = await prisma.conversationMember.findMany({
    where: { conversationId },
    include: { user: true },
  });
  for (const member of members) {
    await createNotification({
      userId: member.userId,
      userEmail: member.user.email,
      type: "SYSTEM",
      title: "Missed call",
      body: `Missed call from ${fromNumber ?? "an unknown number"}`,
      sourceRef: conversationId,
    });
  }
}

// Twilio's RecordingUrl is temporary and Basic-Auth-protected (same as MMS
// media in modules/sms/service.ts) - re-hosts it via storage.ts so Call rows
// don't depend on Twilio's retention window.
export async function saveRecording(callSid: string, recordingUrl: string): Promise<void> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!sid || !token) return;

  const res = await fetch(`${recordingUrl}.mp3`, {
    headers: { authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}` },
  });
  if (!res.ok) {
    logger.error("Failed to download call recording", new Error(`HTTP ${res.status}`));
    return;
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  const { url } = await uploadFile(buffer, `${callSid}.mp3`, "audio/mpeg");

  await prisma.call.updateMany({ where: { callSid }, data: { recordingUrl: url } });
}

// Handles the very first webhook Twilio sends for an inbound call - unlike
// initiatePhoneCall (which gets a callSid back from the create() response),
// an inbound call's CallSid arrives as a param on this webhook itself, so
// the Call row is created with it already attached from the start.
export async function handleInboundVoiceCall(
  callSid: string,
  from: string,
  to: string,
): Promise<string> {
  const contact = await prisma.contact.findFirst({ where: { phone: from } });
  let conversationId: string | null = null;
  let callerName: string | undefined;

  if (contact) {
    const conversation = await prisma.conversation.findFirst({ where: { contactId: contact.id } });
    conversationId = conversation?.id ?? null;
    callerName = contact.name;
  } else {
    const user = await prisma.user.findFirst({ where: { phone: from } });
    callerName = user?.name;
  }

  logger.info("Phone call initiated", { callSid, conversationId, direction: "INBOUND" });

  await prisma.call.create({
    data: {
      conversationId,
      callSid,
      fromNumber: from,
      toNumber: to,
      direction: "INBOUND",
      status: "RINGING",
    },
  });

  return generateInboundTwiML(callerName);
}

export async function getCallHistory(conversationId: string, limit = 20, cursor?: string) {
  return prisma.call.findMany({
    where: { conversationId },
    orderBy: { createdAt: "desc" },
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    take: limit,
  });
}

// Twilio Conferences are created implicitly when a call dials into
// <Dial><Conference>, not via a separate REST call - so "creating" one here
// just means minting the room name every participant's in-app client will
// join, and notifying them over the same call:incoming signal an in-app
// 1:1 call would use.
export async function initiateGroupCall(
  conversationId: string,
  initiatorId: string,
): Promise<string> {
  const conferenceName = `conf-${conversationId}-${randomUUID().slice(0, 8)}`;

  const [members, initiator] = await Promise.all([
    prisma.conversationMember.findMany({
      where: { conversationId, userId: { not: initiatorId } },
    }),
    prisma.user.findUniqueOrThrow({ where: { id: initiatorId } }),
  ]);

  const io = getSocketServer();
  for (const member of members) {
    io.to(userRoom(member.userId)).emit("call:incoming", {
      callId: conferenceName,
      callType: "inapp-audio",
      conversationId,
      fromUserId: initiatorId,
      from: { name: initiator.name, initials: initiator.initials, color: initiator.color },
    });
  }

  return conferenceName;
}

// Admin-only config (in-app/phone/recording/group-call toggles) for the
// workspace's Call Settings screen - same Json? blob pattern as
// Integration.config/AuditLog.metadata rather than one column per toggle.
export async function getCallSettings(workspaceId: string) {
  const workspace = await prisma.workspace.findUniqueOrThrow({
    where: { id: workspaceId },
    select: { callSettings: true },
  });
  return workspace.callSettings ?? {};
}

export async function updateCallSettings(workspaceId: string, callSettings: Prisma.InputJsonValue) {
  const workspace = await prisma.workspace.update({
    where: { id: workspaceId },
    data: { callSettings },
    select: { callSettings: true },
  });
  return workspace.callSettings;
}
