import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as workspaceService from "./service.js";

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
});
