import { router } from "./trpc.js";
import { authTrpcRouter } from "../modules/auth/trpc-router.js";
import { workspaceRouter } from "../modules/workspace/router.js";
import { membersRouter } from "../modules/members/router.js";
import { contactsRouter } from "../modules/contacts/router.js";
import { conversationsRouter } from "../modules/conversations/router.js";
import { messagesRouter } from "../modules/messages/router.js";
import { notificationsRouter } from "../modules/notifications/router.js";
import { smsRouter } from "../modules/sms/router.js";
import { integrationsRouter } from "../modules/integrations/router.js";
import { auditRouter } from "../modules/audit/router.js";
import { callsRouter } from "../modules/calls/router.js";

export const appRouter = router({
  auth: authTrpcRouter,
  workspace: workspaceRouter,
  members: membersRouter,
  contacts: contactsRouter,
  conversations: conversationsRouter,
  messages: messagesRouter,
  notifications: notificationsRouter,
  sms: smsRouter,
  integrations: integrationsRouter,
  audit: auditRouter,
  calls: callsRouter,
});

export type AppRouter = typeof appRouter;
