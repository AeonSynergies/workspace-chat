import { createTRPCProxyClient, httpBatchLink, TRPCClientError } from "@trpc/client";
// Type-only import: no backend code is bundled into the frontend, only the
// router's inferred type shape (this is the standard tRPC monorepo pattern).
import type { AppRouter } from "../../backend/src/trpc/router";
import { API_URL, getAccessToken, refreshSession } from "./auth";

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

export { API_URL };
