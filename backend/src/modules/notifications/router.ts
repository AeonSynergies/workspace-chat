import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as notificationsService from "./service.js";

export const notificationsRouter = router({
  list: protectedProcedure.query(({ ctx }) => notificationsService.listNotifications(ctx.user.id)),

  markRead: protectedProcedure
    .input(z.object({ notificationId: z.string() }))
    .mutation(({ input, ctx }) => notificationsService.markRead(ctx.user.id, input.notificationId)),

  markAllRead: protectedProcedure.mutation(({ ctx }) =>
    notificationsService.markAllRead(ctx.user.id),
  ),
});
