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

export { API_URL };
