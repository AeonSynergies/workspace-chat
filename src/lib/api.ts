import { createTRPCProxyClient, httpBatchLink, TRPCClientError } from "@trpc/client";
// Type-only import: no backend code is bundled into the frontend, only the
// router's inferred type shape (this is the standard tRPC monorepo pattern).
import type { AppRouter } from "../../backend/src/trpc/router";
import { API_URL, getAccessToken, refreshSession } from "./auth";
import type {
  UserSettings,
  UserNotificationPrefs,
  UserPrivacySettings,
  CallSettingsBlob,
} from "@/types";

// Shared by the tRPC link and the REST wrapper below: on a 401, try exactly
// one refresh (refreshSession() coalesces concurrent callers) and retry the
// request once with the new access token before giving up.
async function fetchWithAuthRetry(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status !== 401) return res;

  const refreshed = await refreshSession();
  if (!refreshed) return res;

  const headers = new Headers(init?.headers);
  headers.set("authorization", `Bearer ${refreshed.accessToken}`);
  return fetch(input, { ...init, headers });
}

export const trpc = createTRPCProxyClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${API_URL}/trpc`,
      fetch: fetchWithAuthRetry,
      headers() {
        const token = getAccessToken();
        return token ? { authorization: `Bearer ${token}` } : {};
      },
    }),
  ],
});

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof TRPCClientError && error.data?.httpStatus === 401;
}

export type ApiResult<T> = { data: T } | { error: string };

// Fetch wrapper for the backend's plain REST endpoints (auth, file uploads)
// that don't go through tRPC — same JSON conventions and 401-retry behavior
// as the tRPC link above.
export async function apiRequest<T>(path: string, init?: RequestInit): Promise<ApiResult<T>> {
  const token = getAccessToken();
  const headers = new Headers(init?.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);

  try {
    const res = await fetchWithAuthRetry(`${API_URL}${path}`, { ...init, headers });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
      return {
        error: typeof body?.error === "string" ? body.error : `Request failed (${res.status})`,
      };
    }
    if (res.status === 204) return { data: undefined as T };
    return { data: (await res.json()) as T };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Network error" };
  }
}

// Creates the message row, optionally uploads an MMS attachment to it via
// the existing REST attachments endpoint, then dispatches over Twilio via
// sms.send — mirrors sms/service.ts's sendMessage(conversationId, messageId,
// to, body, channel) on the backend, but the recipient phone is resolved
// server-side from the conversation's linked Contact, so the caller never
// needs to know or pass one.
//
// Once the message row exists, failures are reported via `dispatchError`
// rather than a rejected promise: the caller (useMessages) still has a real
// message id at that point and needs it to render a "Failed - Retry" bubble,
// not to discard the optimistic message like a total failure would.
export async function sendSMSMessage(
  conversationId: string,
  body: string,
  mediaFile?: File,
): Promise<{ message: unknown; dispatchError?: string }> {
  const message = await trpc.messages.send.mutate({ conversationId, channel: "SMS", text: body });

  try {
    let mediaUrl: string | undefined;
    if (mediaFile) {
      const form = new FormData();
      form.append("file", mediaFile);
      const result = await apiRequest<{ url: string }>(`/messages/${message.id}/attachments`, {
        method: "POST",
        body: form,
      });
      if ("error" in result) throw new Error(result.error);
      mediaUrl = result.data.url;
    }

    await trpc.sms.send.mutate({ conversationId, messageId: message.id, body, mediaUrl });
    return { message };
  } catch (err) {
    return { message, dispatchError: err instanceof Error ? err.message : "SMS send failed" };
  }
}

export async function getSMSStatus(
  messageId: string,
): Promise<"SENT" | "DELIVERED" | "READ" | "FAILED"> {
  return trpc.sms.getStatus.query({ messageId });
}

// ---- Phase 6 profile/settings wrappers ----
//
// members.me/updateProfile/updateSettings/updateNotificationPrefs/
// updatePrivacy all return the User record including its settings/
// notificationPrefs/privacy Json? columns, and calls.getSettings/
// updateSettings return Workspace.callSettings (also Json?). Prisma's
// generated type for a Json field is a deeply self-referential union
// (string | number | boolean | JsonValue[] | Record<string, JsonValue> |
// null), and deriving a type from these procedures the normal way —
// `Awaited<ReturnType<typeof trpc.x.y.query>>`, or asserting a call's
// result directly against a concrete shape (`data.settings as
// UserSettings`) — makes tsc fully expand that recursion against our
// (also record-shaped) UserSettings/UserNotificationPrefs/UserPrivacySettings/
// CallSettingsBlob types and blow its instantiation-depth budget
// (TS2589 "Type instantiation is excessively deep"). Casting the client
// procedure function itself through `unknown` sidesteps the expansion
// entirely (unknown's assignability checks are trivial in both
// directions) without any backend change — see components/settings/
// CallSettings.tsx, which hit this first and hard-codes the same pattern
// locally for its two calls.
export type SelfRecord = {
  id: string;
  email: string;
  name: string;
  initials: string;
  color: string;
  phone: string | null;
  bio: string | null;
  avatarUrl: string | null;
  timezone: string | null;
  language: string | null;
  settings: UserSettings | null;
  notificationPrefs: UserNotificationPrefs | null;
  privacy: UserPrivacySettings | null;
  twoFactorEnabled: boolean;
  createdAt: string;
};

const rawGetSelf = trpc.members.me.query as unknown as () => Promise<SelfRecord>;
export const getSelf = (): Promise<SelfRecord> => rawGetSelf();

const rawUpdateProfile = trpc.members.updateProfile.mutate as unknown as (input: {
  name?: string;
  bio?: string;
  avatarUrl?: string;
  phone?: string;
  timezone?: string;
  language?: string;
}) => Promise<SelfRecord>;
export const updateProfile = (input: Parameters<typeof rawUpdateProfile>[0]): Promise<SelfRecord> =>
  rawUpdateProfile(input);

const rawUpdateSettings = trpc.members.updateSettings.mutate as unknown as (
  input: Partial<UserSettings>,
) => Promise<SelfRecord>;
export const updateUserSettings = (input: Partial<UserSettings>): Promise<SelfRecord> =>
  rawUpdateSettings(input);

const rawUpdateNotificationPrefs = trpc.members.updateNotificationPrefs.mutate as unknown as (
  input: Partial<UserNotificationPrefs>,
) => Promise<SelfRecord>;
export const updateUserNotificationPrefs = (
  input: Partial<UserNotificationPrefs>,
): Promise<SelfRecord> => rawUpdateNotificationPrefs(input);

const rawUpdatePrivacy = trpc.members.updatePrivacy.mutate as unknown as (
  input: Partial<UserPrivacySettings>,
) => Promise<SelfRecord>;
export const updateUserPrivacy = (input: Partial<UserPrivacySettings>): Promise<SelfRecord> =>
  rawUpdatePrivacy(input);

export type MutedConversationRow = {
  id: string;
  conversationId: string;
  userId: string;
  muted: boolean;
  conversation: { id: string; name: string; initials: string; color: string };
};
const rawListMutedConversations = trpc.members.listMutedConversations
  .query as unknown as () => Promise<MutedConversationRow[]>;
export const listMutedConversations = (): Promise<MutedConversationRow[]> =>
  rawListMutedConversations();

export type SessionRow = {
  id: string;
  userId: string;
  deviceLabel?: string;
  userAgent?: string;
  createdAt: string;
  current: boolean;
};
const rawGetSessions = trpc.auth.getSessions.query as unknown as () => Promise<SessionRow[]>;
export const getSessions = (): Promise<SessionRow[]> => rawGetSessions();

export type WorkspaceSummary = { id: string; name: string; slug: string };
const rawListWorkspaces = trpc.workspace.list.query as unknown as () => Promise<WorkspaceSummary[]>;
export const listWorkspaces = (): Promise<WorkspaceSummary[]> => rawListWorkspaces();

const rawGetCallSettings = trpc.calls.getSettings.query as unknown as (input: {
  workspaceId: string;
}) => Promise<CallSettingsBlob>;
export const getCallSettings = (workspaceId: string): Promise<CallSettingsBlob> =>
  rawGetCallSettings({ workspaceId });

const rawUpdateCallSettings = trpc.calls.updateSettings.mutate as unknown as (
  input: { workspaceId: string } & Partial<CallSettingsBlob>,
) => Promise<unknown>;
export const updateCallSettings = (
  input: { workspaceId: string } & Partial<CallSettingsBlob>,
): Promise<unknown> => rawUpdateCallSettings(input);

export { API_URL };
