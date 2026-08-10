import { createWorker, type SmsBroadcastJobData } from "../../lib/bullmq.js";
import { sendSMS, sendMMS } from "./twilio.js";

// Rate-limited to 1 job/sec, matching Twilio's per-number throughput
// guidance for a single sending number.
export const smsBroadcastWorker = createWorker<SmsBroadcastJobData>(
  "sms-broadcast",
  async (job) => {
    const { to, body, mediaUrl } = job.data;
    if (mediaUrl) await sendMMS(to, body, mediaUrl);
    else await sendSMS(to, body);
  },
  { limiter: { max: 1, duration: 1000 } },
);
