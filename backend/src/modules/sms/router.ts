import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as smsService from "./service.js";

export const smsRouter = router({
  sendTest: protectedProcedure
    .input(z.object({ to: z.string().min(1), body: z.string().min(1) }))
    .mutation(({ input }) => smsService.sendTestSms(input.to, input.body)),
});
