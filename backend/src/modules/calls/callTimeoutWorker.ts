import { createWorker, type CallTimeoutJobData } from "../../lib/bullmq.js";
import { getCallSession, endCallSession } from "./inAppCalls.js";
import { getSocketServer, userRoom } from "../../lib/socket.js";
import { createCallRecord } from "../messages/service.js";

export const callTimeoutWorker = createWorker<CallTimeoutJobData>("call-timeout", async (job) => {
  const { callId } = job.data;
  const session = await getCallSession(callId);
  // Already accepted/declined/ended by the time this fired - nothing to do.
  if (!session || session.status !== "ringing") return;

  const io = getSocketServer();
  for (const userId of session.participants) {
    io.to(userRoom(userId)).emit("call:missed", { callId });
  }

  await createCallRecord(session.conversationId, {
    callKind: session.callType === "video" ? "INAPP_VIDEO" : "INAPP_AUDIO",
    status: "MISSED",
    startedAt: new Date(session.startedAt),
  });

  await endCallSession(callId);
});
