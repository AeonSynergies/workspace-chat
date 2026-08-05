import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as messagesService from "./service.js";

const channelSchema = z.enum(["INAPP", "SMS"]);

export const messagesRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        conversationId: z.string(),
        cursor: z.string().optional(),
        limit: z.number().min(1).max(200).optional(),
      }),
    )
    .query(({ input }) =>
      messagesService.listMessages(input.conversationId, input.cursor, input.limit),
    ),

  send: protectedProcedure
    .input(
      z.object({
        conversationId: z.string(),
        channel: channelSchema,
        text: z.string().min(1),
        replyToId: z.string().optional(),
      }),
    )
    .mutation(({ input, ctx }) => messagesService.sendMessage({ ...input, authorId: ctx.user.id })),

  react: protectedProcedure
    .input(z.object({ messageId: z.string(), emoji: z.string().min(1) }))
    .mutation(({ input, ctx }) =>
      messagesService.addReaction(input.messageId, ctx.user.id, input.emoji),
    ),
});
