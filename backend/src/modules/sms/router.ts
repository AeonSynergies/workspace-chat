import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as smsService from "./service.js";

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
