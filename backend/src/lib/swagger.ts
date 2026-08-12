import type { Express } from "express";
import swaggerJsdoc from "swagger-jsdoc";
import { apiReference } from "@scalar/express-api-reference";

// Documents only the plain REST endpoints (webhooks, SDK auth, file upload,
// health) - tRPC procedures have no REST path/method for swagger-jsdoc's
// JSDoc-comment-based generator to attach to, so they're documented
// separately in backend/API.md instead.
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Workspace Chat API",
      version: "0.1.0",
      description:
        "REST endpoints for Workspace Chat: Twilio webhooks, SDK auth, file uploads, and the health check. " +
        "tRPC procedures, Socket.io events, the auth flow, and the webhook payload format are documented in backend/API.md.",
    },
    servers: [{ url: process.env.BACKEND_URL ?? "http://localhost:3001" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
    },
  },
  apis: ["./src/modules/**/*.ts", "./src/server.ts"],
});

// Mounted at GET /docs, development only - this backend has no public
// developer audience, so there's no reason to ship the reference UI (or
// scan JSDoc comments for it) in production.
export function mountApiDocs(app: Express): void {
  if (process.env.NODE_ENV === "production") return;
  app.get("/docs", apiReference({ spec: { content: swaggerSpec } }));
}
