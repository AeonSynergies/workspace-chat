// Talks to the backend's REST auth routes (backend/src/modules/auth) rather
// than tRPC — login/refresh/logout need to work before the client holds a
// token to authenticate a tRPC call with.
export type AuthUser = {
  id: string;
  email: string;
  name: string;
  initials: string;
  color: string;
};

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

// Deliberately in-memory only (a module-level variable, never persisted to
// localStorage/sessionStorage) so a refresh token can't be exfiltrated via
// XSS reading browser storage. The tradeoff: a page reload clears the
// session and the user has to log in again.
let session: AuthSession | null = null;
let refreshInFlight: Promise<AuthSession | null> | null = null;

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: unknown } | null;
  return typeof body?.error === "string" ? body.error : fallback;
}

export function getSession(): AuthSession | null {
  return session;
}

export function getAccessToken(): string | null {
  return session?.accessToken ?? null;
}

// Multi-account support: pass a distinct `deviceLabel` per signed-in account
// so each login mints its own Redis-backed session instead of clobbering one
// shared refresh token.
export async function login(
  email: string,
  password: string,
  deviceLabel?: string,
): Promise<AuthSession> {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, deviceLabel }),
  });
  if (!res.ok) throw new Error(await parseErrorMessage(res, "Login failed"));
  const data = (await res.json()) as AuthSession;
  session = data;
  return data;
}

// Coalesces concurrent callers (e.g. several 401s firing at once) onto a
// single in-flight refresh, since the backend rotates-and-revokes on every
// call — two parallel refreshes would have the second invalidate the first.
export async function refreshSession(): Promise<AuthSession | null> {
  if (!session) return null;
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const current = session;
    if (!current) return null;
    try {
      const res = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!res.ok) {
        session = null;
        return null;
      }
      const { accessToken, refreshToken } = (await res.json()) as {
        accessToken: string;
        refreshToken: string;
      };
      const next: AuthSession = { ...current, accessToken, refreshToken };
      session = next;
      return next;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export async function logout(): Promise<void> {
  if (session) {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    }).catch(() => undefined);
  }
  session = null;
}

export { API_URL };
