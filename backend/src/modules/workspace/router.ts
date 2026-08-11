import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as workspaceService from "./service.js";

const roleSchema = z.enum(["ADMIN", "AUTH_USER", "MEMBER", "EXTERNAL"]);

export const workspaceRouter = router({
  // Multi-account/workspace switcher (see Rail's account switcher + Header's
  // workspace dropdown on the frontend).
  list: protectedProcedure.query(({ ctx }) => workspaceService.listWorkspacesForUser(ctx.user.id)),

  get: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .query(({ input }) => workspaceService.getWorkspace(input.workspaceId)),

  update: protectedProcedure
    .input(
      z.object({
        workspaceId: z.string(),
        name: z.string().optional(),
        slug: z.string().optional(),
        color: z.string().optional(),
        initials: z.string().optional(),
      }),
    )
    .mutation(({ input }) => {
      const { workspaceId, ...data } = input;
      return workspaceService.updateWorkspace(workspaceId, data);
    }),

  checkSlugAvailable: protectedProcedure
    .input(z.object({ slug: z.string().min(1), excludeWorkspaceId: z.string().optional() }))
    .query(({ input }) =>
      workspaceService.checkSlugAvailable(input.slug, input.excludeWorkspaceId),
    ),

  sendInvites: protectedProcedure
    .input(
      z.object({
        workspaceId: z.string(),
        invites: z
          .array(
            z.object({
              email: z.string().email(),
              name: z.string().min(1),
              role: roleSchema.optional(),
            }),
          )
          .min(1),
      }),
    )
    .mutation(({ input, ctx }) =>
      workspaceService.sendInvites(input.workspaceId, input.invites, ctx.user.id),
    ),

  completeOnboarding: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .mutation(({ input }) => workspaceService.completeOnboarding(input.workspaceId)),

  getOnboardingStatus: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .query(({ input }) => workspaceService.getOnboardingStatus(input.workspaceId)),
});
