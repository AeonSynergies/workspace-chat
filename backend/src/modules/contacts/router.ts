import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as contactsService from "./service.js";

export const contactsRouter = router({
  list: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .query(({ input }) => contactsService.listContacts(input.workspaceId)),

  create: protectedProcedure
    .input(
      z.object({
        workspaceId: z.string(),
        name: z.string().min(1),
        phone: z.string().min(1),
        color: z.string(),
        initials: z.string(),
      }),
    )
    .mutation(({ input }) => {
      const { workspaceId, ...data } = input;
      return contactsService.createContact(workspaceId, data);
    }),

  resendInvite: protectedProcedure
    .input(z.object({ contactId: z.string() }))
    .mutation(({ input }) => contactsService.resendInvite(input.contactId)),

  delete: protectedProcedure
    .input(z.object({ contactId: z.string() }))
    .mutation(({ input }) => contactsService.deleteContact(input.contactId)),

  sendInvite: protectedProcedure
    .input(z.object({ contactId: z.string() }))
    .mutation(({ input, ctx }) =>
      contactsService.sendWorkspaceInvite(input.contactId, ctx.user.id),
    ),

  upgradeToExternal: protectedProcedure
    .input(z.object({ contactId: z.string() }))
    .mutation(({ input, ctx }) =>
      contactsService.upgradeContactToExternal(input.contactId, ctx.user.id),
    ),
});
