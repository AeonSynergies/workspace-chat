import { createWorker, type SmsNudgeJobData } from "../../lib/bullmq.js";
import { sendNudge } from "./service.js";

export const smsNudgeWorker = createWorker<SmsNudgeJobData>("sms-nudge", async (job) => {
  await sendNudge(job.data.userId, job.data.workspaceId, job.data.messagePreview);
});
