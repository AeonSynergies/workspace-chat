import { createWorker } from "../../lib/bullmq.js";
import { prisma } from "../../lib/prisma.js";

// Fires 7 days after sendWorkspaceInvite queued it. If the contact never
// accepted (still sitting in "invited"), revert them to a plain "contact" so
// the UI doesn't show a stale pending invite forever. A contact who did
// accept was already moved to "external" by upgradeContactToExternal, so
// this is a no-op for them.
export const inviteExpiryWorker = createWorker<{ contactId: string }>(
  "contact-invite-expiry",
  async (job) => {
    const contact = await prisma.contact.findUnique({ where: { id: job.data.contactId } });
    if (!contact || contact.status !== "invited") return;
    await prisma.contact.update({ where: { id: contact.id }, data: { status: "contact" } });
  },
);
