import { z } from "zod";
import { router, protectedProcedure } from "../../trpc/trpc.js";
import * as membersService from "./service.js";

const roleSchema = z.enum(["ADMIN", "AUTH_USER", "MEMBER", "EXTERNAL"]);

const updateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  bio: z.string().max(280).optional(),
  avatarUrl: z.string().url().optional(),
  phone: z.string().optional(),
  timezone: z.string().optional(),
  language: z.string().optional(),
});

// Partial blobs persisted as-is into User.settings/notificationPrefs/privacy
// (Json? columns) — the client sends only the keys it's changing, merged
// client-side against the previously-fetched blob before calling this.
const settingsSchema = z
  .object({
    theme: z.enum(["light", "dark", "system"]),
    density: z.enum(["comfortable", "compact"]),
    fontSize: z.enum(["small", "medium", "large"]),
    sendOnEnter: z.boolean(),
    showReadReceipts: z.boolean(),
    messageSound: z.boolean(),
    callRingtone: z.boolean(),
  })
  .partial();

const notificationPrefsSchema = z
  .object({
    desktopEnabled: z.boolean(),
    emailEnabled: z.boolean(),
    smsEnabled: z.boolean(),
    emailFrequency: z.enum(["immediately", "hourly", "daily", "never"]),
    inactivityThresholdMinutes: z.number().int().positive(),
  })
  .partial();

const privacySchema = z
  .object({
    profileVisibility: z.enum(["everyone", "workspace", "nobody"]),
    presenceVisibility: z.enum(["everyone", "workspace", "nobody"]),
    readReceiptsEnabled: z.boolean(),
  })
  .partial();

export const membersRouter = router({
  list: protectedProcedure
    .input(z.object({ workspaceId: z.string() }))
    .query(({ input }) => membersService.listMembers(input.workspaceId)),

  me: protectedProcedure.query(({ ctx }) => membersService.getSelf(ctx.user.id)),

  updateProfile: protectedProcedure
    .input(updateProfileSchema)
    .mutation(({ input, ctx }) => membersService.updateProfile(ctx.user.id, input)),

  updateSettings: protectedProcedure
    .input(settingsSchema)
    .mutation(({ input, ctx }) => membersService.updateSettings(ctx.user.id, input)),

  updateNotificationPrefs: protectedProcedure
    .input(notificationPrefsSchema)
    .mutation(({ input, ctx }) => membersService.updateNotificationPrefs(ctx.user.id, input)),

  updatePrivacy: protectedProcedure
    .input(privacySchema)
    .mutation(({ input, ctx }) => membersService.updatePrivacy(ctx.user.id, input)),

  muteConversation: protectedProcedure
    .input(z.object({ conversationId: z.string(), muted: z.boolean() }))
    .mutation(({ input, ctx }) =>
      membersService.setConversationMuted(input.conversationId, ctx.user.id, input.muted),
    ),

  listMutedConversations: protectedProcedure.query(({ ctx }) =>
    membersService.listMutedConversations(ctx.user.id),
  ),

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
