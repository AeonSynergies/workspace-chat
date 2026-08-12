// Vitest global setup: runs once, before any test file's modules load, in
// the shared process the "threads" pool uses - so env vars set here via
// `??=` (defaults only, never overriding a value the environment already
// provides - CI supplies real DATABASE_URL/REDIS_URL for its Postgres/Redis
// service containers) are visible by the time setup.ts and the test files
// themselves import anything that reads process.env at module-load time
// (lib/prisma.ts, lib/redis.ts, modules/auth/service.ts, etc).
import { execSync } from "node:child_process";

export default async function globalSetup(): Promise<void> {
  process.env.NODE_ENV ??= "test";
  process.env.DATABASE_URL ??=
    "postgresql://workspace:workspace@localhost:5432/workspace_chat_test";
  process.env.REDIS_URL ??= "redis://localhost:6379";
  process.env.JWT_ACCESS_SECRET ??= "test-access-secret";
  process.env.JWT_REFRESH_SECRET ??= "test-refresh-secret";
  process.env.JWT_INVITE_SECRET ??= "test-invite-secret";
  process.env.JWT_ACCESS_TTL ??= "15m";
  process.env.JWT_REFRESH_TTL_DAYS ??= "7";
  process.env.CORS_ORIGINS ??= "http://localhost:3000";
  process.env.TWILIO_ACCOUNT_SID ??= "ACtest00000000000000000000000000";
  process.env.TWILIO_AUTH_TOKEN ??= "test-auth-token";
  process.env.TWILIO_PHONE_NUMBER ??= "+15550000000";

  // Applies the committed migrations to whatever DATABASE_URL points at -
  // non-interactive, matching how CI/production deploy (see DEPLOYMENT.md),
  // unlike `prisma migrate dev` which prompts for a migration name.
  execSync("npx prisma migrate deploy", { env: process.env, stdio: "inherit" });
}
