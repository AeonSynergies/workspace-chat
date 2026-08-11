import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { createServer } from "node:http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "./trpc/router.js";
import { createContext } from "./trpc/context.js";
import { authRouter } from "./modules/auth/router.js";
import { attachmentsRouter } from "./modules/messages/attachments.js";
import { avatarRouter } from "./modules/members/avatar.js";
import { logoRouter } from "./modules/workspace/logo.js";
import { sdkRouter } from "./modules/integrations/sdk-router.js";
import { smsWebhookRouter } from "./modules/sms/webhook.js";
import { voiceWebhookRouter } from "./modules/calls/webhook.js";
import { initSocketServer } from "./lib/socket.js";
import { subscribeToPresenceExpiry } from "./modules/members/presence.js";
import "./modules/notifications/worker.js";
import "./modules/sms/nudgeWorker.js";
import "./modules/sms/broadcastWorker.js";
import "./modules/contacts/inviteExpiryWorker.js";
import "./modules/calls/callTimeoutWorker.js";
import "./modules/integrations/webhookWorker.js";

const corsOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:3000").split(",");

const app = express();

// Twilio's webhook signature is computed over the exact URL Twilio hit,
// including scheme/host - behind a reverse proxy/load balancer that means
// trusting X-Forwarded-* rather than the raw socket's protocol/host.
app.set("trust proxy", true);

app.use(helmet());
app.use(cors({ origin: corsOrigins, credentials: true }));

// Twilio posts form-encoded webhooks; everything else in this API is JSON.
app.use("/webhooks/twilio", express.urlencoded({ extended: false }), smsWebhookRouter);
app.use("/webhooks/twilio/voice", express.urlencoded({ extended: false }), voiceWebhookRouter);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);
app.use("/messages", attachmentsRouter);
app.use("/members", avatarRouter);
app.use("/workspace", logoRouter);
app.use("/api/sdk", sdkRouter);

app.use(
  "/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
  }),
);

const httpServer = createServer(app);
initSocketServer(httpServer, corsOrigins);
subscribeToPresenceExpiry().catch((err) => {
  console.error("Failed to subscribe to Redis presence expiry events:", err);
});

const port = Number(process.env.PORT ?? 3001);
httpServer.listen(port, () => {
  console.log(`Workspace Chat backend listening on :${port}`);
});
