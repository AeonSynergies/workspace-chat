import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import { prisma } from "../../lib/prisma.js";
import { generateAccessToken, endCall } from "./twilio-voice.js";
import * as callsService from "./service.js";

export const callsRouter = router({
  getAccessToken: protectedProcedure.query(async ({ ctx }) => {
    const membership = await prisma.workspaceMember.findFirst({ where: { userId: ctx.user.id } });
    if (!membership) throw new Error("User has no workspace to place calls from");
    return { token: generateAccessToken(ctx.user.id, membership.workspaceId) };
  }),

  initiate: protectedProcedure
    .input(z.object({ conversationId: z.string(), to: z.string().min(1) }))
    .mutation(async ({ input }) => {
      const from = process.env.TWILIO_CALLER_ID;
      if (!from) throw new Error("TWILIO_CALLER_ID is not configured");
      const callSid = await callsService.initiatePhoneCall(from, input.to, input.conversationId);
      return { callSid };
    }),

  end: protectedProcedure
    .input(z.object({ callSid: z.string() }))
    .mutation(({ input }) => endCall(input.callSid)),

  getHistory: protectedProcedure
    .input(
      z.object({
        conversationId: z.string(),
        limit: z.number().min(1).max(100).optional(),
        cursor: z.string().optional(),
      }),
    )
    .query(({ input }) =>
      callsService.getCallHistory(input.conversationId, input.limit, input.cursor),
    ),

  initiateGroup: protectedProcedure
    .input(z.object({ conversationId: z.string() }))
    .mutation(({ input, ctx }) =>
      callsService.initiateGroupCall(input.conversationId, ctx.user.id),
    ),

  getSettings: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .query(({ input }) => callsService.getCallSettings(input.workspaceId)),

  updateSettings: protectedProcedure
    .input(
      z.object({
        workspaceId: z.string(),
        inAppCallsEnabled: z.boolean().optional(),
        phoneCallsEnabled: z.boolean().optional(),
        recordingEnabled: z.boolean().optional(),
        groupCallsEnabled: z.boolean().optional(),
      }),
    )
    .mutation(({ input }) => {
      const { workspaceId, ...settings } = input;
      return callsService.updateCallSettings(workspaceId, settings);
    }),
});
