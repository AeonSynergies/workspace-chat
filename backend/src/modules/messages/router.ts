import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as messagesService from "./service.js";

const channelSchema = z.enum(["INAPP", "SMS"]);

export const messagesRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        conversationId: z.string(),
        limit: z.number().min(1).max(200).optional(),
        cursor: z.string().optional(),
      }),
    )
    .query(({ input }) =>
      messagesService.getMessages(input.conversationId, input.limit, input.cursor),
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
    .mutation(({ input, ctx }) =>
      messagesService.createMessage({ ...input, authorId: ctx.user.id }),
    ),

  // Add or remove a reaction through one procedure, per spec ("add/remove
  // reaction"); `remove: true` deletes instead of upserting.
  react: protectedProcedure
    .input(
      z.object({ messageId: z.string(), emoji: z.string().min(1), remove: z.boolean().optional() }),
    )
    .mutation(async ({ input, ctx }) => {
      if (input.remove) {
        await messagesService.removeReaction(input.messageId, ctx.user.id, input.emoji);
        return { removed: true as const };
      }
      const reaction = await messagesService.addReaction(input.messageId, ctx.user.id, input.emoji);
      return { removed: false as const, reaction };
    }),

  thread: protectedProcedure
    .input(z.object({ parentMessageId: z.string() }))
    .query(({ input }) => messagesService.getThreadReplies(input.parentMessageId)),

  replyToThread: protectedProcedure
    .input(
      z.object({
        parentMessageId: z.string(),
        channel: channelSchema,
        text: z.string().min(1),
      }),
    )
    .mutation(({ input, ctx }) =>
      messagesService.createThreadReply({ ...input, authorId: ctx.user.id }),
    ),
});
