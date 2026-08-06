import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as auditService from "./service.js";

export const auditRouter = router({
  list: protectedProcedure
    .input(z.object({ workspaceId: z.string(), limit: z.number().min(1).max(500).optional() }))
    .query(({ input }) => auditService.listAuditLog(input.workspaceId, input.limit)),
});
