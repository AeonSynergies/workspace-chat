// Plain Express REST routes, not tRPC — the requested paths (POST /auth/login
// etc.) are conventional REST, and login/refresh/logout need to run before a
// client has a token to authenticate a tRPC call with.
import { Router } from "express";
import { z } from "zod";
import { login, logout, refresh } from "./service.js";

export const authRouter = Router();

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  deviceLabel: z.string().optional(),
});

authRouter.post("/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  try {
    const result = await login(
      parsed.data.email,
      parsed.data.password,
      parsed.data.deviceLabel,
      firstHeader(req.headers["user-agent"]),
    );
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : "Login failed" });
  }
});

const refreshSchema = z.object({ refreshToken: z.string().min(1) });

authRouter.post("/refresh", async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  try {
    const result = await refresh(parsed.data.refreshToken);
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: err instanceof Error ? err.message : "Refresh failed" });
  }
});

authRouter.post("/logout", async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  await logout(parsed.data.refreshToken);
  res.status(204).end();
});
