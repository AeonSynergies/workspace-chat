// Everything here needs an already-authenticated user (change password, list/
// revoke sessions, manage 2FA) so it's plain tRPC, unlike router.ts's REST
// login/refresh/logout — those run before a client has a token at all.
import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as authService from "./service.js";

export const authTrpcRouter = router({
  changePassword: protectedProcedure
    .input(z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(8) }))
    .mutation(({ input, ctx }) =>
      authService.changePassword(ctx.user.id, input.currentPassword, input.newPassword),
    ),

  getSessions: protectedProcedure.query(({ ctx }) =>
    authService.getSessions(ctx.user.id, ctx.sessionId),
  ),

  revokeSession: protectedProcedure
    .input(z.object({ sessionId: z.string().min(1) }))
    .mutation(({ input, ctx }) => {
      if (input.sessionId === ctx.sessionId) {
        throw new Error("Can't revoke the session you're currently using — sign out instead");
      }
      return authService.revokeSession(input.sessionId, ctx.user.id);
    }),

  generateTwoFactorSecret: protectedProcedure.mutation(({ ctx }) =>
    authService.generateTwoFactorSecret(ctx.user.id, ctx.user.email),
  ),

  verifyTwoFactorSetup: protectedProcedure
    .input(z.object({ code: z.string().min(6).max(6) }))
    .mutation(({ input, ctx }) => authService.verifyTwoFactorSetup(ctx.user.id, input.code)),

  disableTwoFactor: protectedProcedure
    .input(z.object({ code: z.string().min(6).max(6) }))
    .mutation(({ input, ctx }) => authService.disableTwoFactor(ctx.user.id, input.code)),
});
