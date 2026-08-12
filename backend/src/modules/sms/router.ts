import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import { prisma } from "../../lib/prisma.js";
import { checkRateLimit } from "../../lib/rateLimit.js";
import * as smsService from "./service.js";

const SMS_SEND_RATE_LIMIT = 60;
const SMS_SEND_RATE_WINDOW_MS = 60_000;

export const smsRouter = router({
  send: protectedProcedure
    .input(
      z.object({
        conversationId: z.string(),
        messageId: z.string(),
        body: z.string().min(1),
        mediaUrl: z.string().optional(),
      }),
    )
    // Rate-limited per workspace (not per user/IP - see lib/rateLimit.ts),
    // matching Twilio's own throughput guidance for a single number rather
    // than an arbitrary per-caller limit.
    .use(async ({ input, next }) => {
      const conversation = await prisma.conversation.findUniqueOrThrow({
        where: { id: input.conversationId },
        select: { workspaceId: true },
      });
      const allowed = checkRateLimit(
        `sms-send:${conversation.workspaceId}`,
        SMS_SEND_RATE_LIMIT,
        SMS_SEND_RATE_WINDOW_MS,
      );
      if (!allowed) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "SMS send rate limit exceeded for this workspace - try again in a minute.",
        });
      }
      return next();
    })
    .mutation(({ input }) =>
      smsService.sendMessageForConversation(
        input.conversationId,
        input.messageId,
        input.body,
        input.mediaUrl,
      ),
    ),

  broadcast: protectedProcedure
    .input(
      z.object({
        conversationId: z.string(),
        body: z.string().min(1),
        mediaUrl: z.string().optional(),
      }),
    )
    .mutation(({ input }) =>
      smsService.broadcastSMS(input.conversationId, input.body, input.mediaUrl),
    ),

  getStatus: protectedProcedure
    .input(z.object({ messageId: z.string() }))
    .query(({ input }) => smsService.getMessageStatus(input.messageId)),
});
