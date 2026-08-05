import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as integrationsService from "./service.js";

export const integrationsRouter = router({
  list: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .query(({ input }) => integrationsService.listIntegrations(input.workspaceId)),

  connect: protectedProcedure
    .input(
      z.object({ workspaceId: z.string(), name: z.string().min(1), provider: z.string().min(1) }),
    )
    .mutation(({ input }) =>
      integrationsService.connectIntegration(input.workspaceId, input.name, input.provider),
    ),

  disconnect: protectedProcedure
    .input(z.object({ integrationId: z.string() }))
    .mutation(({ input }) => integrationsService.disconnectIntegration(input.integrationId)),
});
