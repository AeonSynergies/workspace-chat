// Scaffolding for future auth integration; no session/token handling exists yet.
export type AuthSession = { userId: string; token: string } | null;

export function getSession(): AuthSession {
  return null;
}
