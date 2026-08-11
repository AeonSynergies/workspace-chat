import type { SDKUser } from "./types";

export type ExchangeResult = {
  accessToken: string;
  refreshToken: string;
  workspaceId: string;
  user: SDKUser;
};

/**
 * Wraps the SDK token-exchange endpoint (`POST /api/sdk/auth/exchange`) and
 * holds the current access token in memory for the lifetime of the
 * `WorkspaceSDK` instance — never persisted to localStorage/sessionStorage.
 * This SDK is embedded inside an arbitrary host app's page, so it has to be
 * at least as careful with tokens as the main app's own `src/lib/auth.ts`
 * (which uses the same in-memory-only approach for exactly the same reason:
 * a token in web storage is readable by any XSS on the host page).
 */
export class AuthManager {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private workspaceId: string | null = null;
  private user: SDKUser | null = null;

  async exchange(
    apiUrl: string,
    apiKey: string,
    hostUserId: string,
    hostUserName?: string,
  ): Promise<ExchangeResult> {
    const res = await fetch(`${apiUrl}/api/sdk/auth/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      // No Authorization header on this call by design — the API key IS the
      // credential being exchanged for a token pair.
      body: JSON.stringify({ apiKey, hostUserId, hostUserName }),
    });

    const body = (await res.json().catch(() => null)) as
      (ExchangeResult & { error?: string }) | { error: string } | null;

    if (!res.ok) {
      const message =
        body && typeof body === "object" && "error" in body && typeof body.error === "string"
          ? body.error
          : `Token exchange failed (${res.status})`;
      throw new Error(message);
    }
    if (!body || !("accessToken" in body)) {
      throw new Error("Token exchange returned an unexpected response");
    }

    this.accessToken = body.accessToken;
    this.refreshToken = body.refreshToken;
    this.workspaceId = body.workspaceId;
    this.user = body.user;

    return {
      accessToken: body.accessToken,
      refreshToken: body.refreshToken,
      workspaceId: body.workspaceId,
      user: body.user,
    };
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  getRefreshToken(): string | null {
    return this.refreshToken;
  }

  getWorkspaceId(): string | null {
    return this.workspaceId;
  }

  getUser(): SDKUser | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return this.accessToken !== null;
  }

  /** `{ authorization: "Bearer <token>" }`, or `{}` if not yet authenticated. */
  getAuthHeader(): Record<string, string> {
    return this.accessToken ? { authorization: `Bearer ${this.accessToken}` } : {};
  }

  clear(): void {
    this.accessToken = null;
    this.refreshToken = null;
    this.workspaceId = null;
    this.user = null;
  }
}
