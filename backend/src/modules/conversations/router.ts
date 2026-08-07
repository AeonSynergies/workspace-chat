import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as conversationsService from "./service.js";

const conversationTypeSchema = z.enum(["PERSON", "GROUP", "BROADCAST", "EXTERNAL"]);
const channelSchema = z.enum(["INAPP", "SMS"]);

export const conversationsRouter = router({
  list: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .query(({ input, ctx }) =>
      conversationsService.listConversations(input.workspaceId, ctx.user.id),
    ),

  get: protectedProcedure
    .input(z.object({ conversationId: z.string() }))
    .query(({ input }) => conversationsService.getConversation(input.conversationId)),

  create: protectedProcedure
    .input(
      z.object({
        workspaceId: z.string(),
        name: z.string().min(1),
        type: conversationTypeSchema,
        defaultChannel: channelSchema,
        initials: z.string(),
        color: z.string(),
        subtitle: z.string().optional(),
        isExternal: z.boolean().optional(),
        memberIds: z.array(z.string()),
      }),
    )
    .mutation(({ input }) => conversationsService.createConversation(input)),

  markRead: protectedProcedure
    .input(z.object({ conversationId: z.string() }))
    .mutation(({ input, ctx }) => conversationsService.markRead(input.conversationId, ctx.user.id)),

  updateChannel: protectedProcedure
    .input(z.object({ conversationId: z.string(), channel: channelSchema }))
    .mutation(({ input }) =>
      conversationsService.updateChannel(input.conversationId, input.channel),
    ),
});
