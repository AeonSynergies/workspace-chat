// Per-test-file setup, loaded before each test file's own imports run (see
// vitest.config.ts's `setupFiles`). vi.mock calls here are hoisted by
// Vitest's transform and apply to every test file that pulls these modules
// in transitively, so individual test files don't need to repeat them.
import { beforeEach, vi } from "vitest";
import { prisma } from "../lib/prisma.js";

// getSocketServer() throws until initSocketServer() has bound a real
// Socket.io server to an HTTP server (see server.ts) - none of these tests
// spin one up, so every service module that broadcasts over sockets needs
// this stubbed rather than throwing.
vi.mock("../lib/socket.js", () => ({
  getSocketServer: () => ({ to: () => ({ emit: vi.fn() }) }),
  conversationRoom: (id: string) => `conversation:${id}`,
  userRoom: (id: string) => `user:${id}`,
  workspaceRoom: (id: string) => `workspace:${id}`,
  isUserConnected: () => false,
}));

// BullMQ queues need a Redis connection and a worker process to drain them;
// tests only assert on the synchronous DB/HTTP behavior of the functions
// that enqueue jobs, not on the queued jobs themselves.
vi.mock("../lib/bullmq.js", () => ({
  createQueue: () => ({ add: vi.fn(), getJob: vi.fn().mockResolvedValue(null) }),
  createWorker: () => ({ on: vi.fn() }),
  scheduleNudge: vi.fn(),
  cancelNudge: vi.fn(),
  smsBroadcastQueue: { add: vi.fn() },
  scheduleCallTimeout: vi.fn(),
  cancelCallTimeout: vi.fn(),
  callTimeoutQueue: { add: vi.fn(), getJob: vi.fn().mockResolvedValue(null) },
  webhookQueue: { add: vi.fn() },
}));

vi.mock("../modules/integrations/webhooks.js", () => ({
  deliverWebhook: vi.fn(),
}));

// Real Twilio credentials/network are never available in CI - sendSMS/
// sendMMS are mocked so tests can assert "was Twilio called with the right
// params" without an outbound request, and validateWebhook always accepts
// so webhook-route tests can focus on the resulting DB/HTTP behavior rather
// than reproducing Twilio's HMAC signing scheme. formatPhoneNumber is left
// real - it's a pure function other modules rely on for normalization.
vi.mock("../modules/sms/twilio.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../modules/sms/twilio.js")>();
  return {
    ...actual,
    sendSMS: vi.fn().mockResolvedValue({ sid: "SMtest00000000000000000000000000" }),
    sendMMS: vi.fn().mockResolvedValue({ sid: "SMtest00000000000000000000000000" }),
    validateWebhook: vi.fn().mockReturnValue(true),
  };
});

const TABLES = [
  "AuditLog",
  "Reaction",
  "Attachment",
  "Message",
  "Call",
  "ConversationMember",
  "Conversation",
  "Contact",
  "Integration",
  "WorkspaceMember",
  "Workspace",
  "User",
];

beforeEach(async () => {
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${TABLES.map((t) => `"${t}"`).join(", ")} CASCADE`,
  );
});
