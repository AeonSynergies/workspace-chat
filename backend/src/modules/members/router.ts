import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as membersService from "./service.js";

const roleSchema = z.enum(["ADMIN", "AUTH_USER", "MEMBER", "EXTERNAL"]);

export const membersRouter = router({
  list: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .query(({ input }) => membersService.listMembers(input.workspaceId)),

  invite: protectedProcedure
    .input(
      z.object({ workspaceId: z.string(), email: z.string().email(), name: z.string().min(1) }),
    )
    .mutation(({ input, ctx }) =>
      membersService.inviteMember(input.workspaceId, input.email, input.name, ctx.user.id),
    ),

  updateRole: protectedProcedure
    .input(z.object({ memberId: z.string(), role: roleSchema }))
    .mutation(({ input, ctx }) =>
      membersService.updateMemberRole(input.memberId, input.role, ctx.user.id),
    ),

  remove: protectedProcedure
    .input(z.object({ memberId: z.string() }))
    .mutation(({ input, ctx }) => membersService.removeMember(input.memberId, ctx.user.id)),
});
