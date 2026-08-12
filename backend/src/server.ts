import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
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
import { logger } from "./lib/logger.js";
import { mountApiDocs } from "./lib/swagger.js";
import "./modules/notifications/worker.js";
import "./modules/sms/nudgeWorker.js";
import "./modules/sms/broadcastWorker.js";
import "./modules/contacts/inviteExpiryWorker.js";
import "./modules/calls/callTimeoutWorker.js";
import "./modules/integrations/webhookWorker.js";

const corsOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:3000").split(",");
const isProduction = process.env.NODE_ENV === "production";

const app = express();

// Twilio's webhook signature is computed over the exact URL Twilio hit,
// including scheme/host - behind a reverse proxy/load balancer that means
// trusting X-Forwarded-* rather than the raw socket's protocol/host.
app.set("trust proxy", true);

// Mounted before helmet/cors/rate-limiting on purpose: the reference UI's
// own page (see lib/swagger.ts) loads its rendering script from Scalar's
// CDN, which the strict CSP below would block, and it never runs in
// production anyway (mountApiDocs no-ops there) so it doesn't need the rest
// of this hardening applied to it.
mountApiDocs(app);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        "default-src": ["'self'"],
      },
    },
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  }),
);
app.use(cors({ origin: corsOrigins, credentials: true }));

app.use((req, res, next) => {
  const startedAt = Date.now();
  res.on("finish", () => {
    logger.info("http request", {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
    });
  });
  next();
});

// Global: 100 requests/minute per IP. Auth/SMS-send/file-upload have their
// own tighter limits layered on top (see the /auth mount below, sms/
// router.ts's send procedure, and messages/attachments.ts).
app.use(rateLimit({ windowMs: 60_000, limit: 100, standardHeaders: true, legacyHeaders: false }));

// Twilio posts form-encoded webhooks; everything else in this API is JSON.
app.use("/webhooks/twilio", express.urlencoded({ extended: false }), smsWebhookRouter);
app.use("/webhooks/twilio/voice", express.urlencoded({ extended: false }), voiceWebhookRouter);

app.use(express.json());

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Health check
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: The server is up.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: ok }
 */
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

const authLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/auth", authLimiter, authRouter);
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
  logger.error("Failed to subscribe to Redis presence expiry events", err);
});

const port = Number(process.env.PORT ?? 3001);
httpServer.listen(port, () => {
  logger.info(`Workspace Chat backend listening on :${port}`, {
    port,
    nodeEnv: process.env.NODE_ENV,
    isProduction,
  });
});
