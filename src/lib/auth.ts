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

const STORAGE_KEY = "workspace-chat.auth";
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

function loadSession(): AuthSession | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

let session: AuthSession | null = loadSession();

function persist(next: AuthSession | null): void {
  session = next;
  if (typeof localStorage === "undefined") return;
  if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  else localStorage.removeItem(STORAGE_KEY);
}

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
// so each login mints its own backend Session row instead of clobbering one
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
  persist(data);
  return data;
}

export async function refreshSession(): Promise<AuthSession | null> {
  if (!session) return null;
  const res = await fetch(`${API_URL}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken: session.refreshToken }),
  });
  if (!res.ok) {
    persist(null);
    return null;
  }
  const { accessToken, refreshToken } = (await res.json()) as {
    accessToken: string;
    refreshToken: string;
  };
  const next: AuthSession = { ...session, accessToken, refreshToken };
  persist(next);
  return next;
}

export async function logout(): Promise<void> {
  if (session) {
    await fetch(`${API_URL}/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    }).catch(() => undefined);
  }
  persist(null);
}
