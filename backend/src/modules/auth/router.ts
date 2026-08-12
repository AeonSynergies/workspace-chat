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

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Log in with email and password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email: { type: string, format: email }
 *               password: { type: string }
 *               deviceLabel: { type: string }
 *     responses:
 *       200:
 *         description: Access/refresh token pair and the authenticated user.
 *       401:
 *         description: Invalid email or password.
 */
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

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     summary: Exchange a refresh token for a new (rotated) token pair
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: New access/refresh token pair. The presented refresh token is invalidated.
 *       401:
 *         description: The refresh token is invalid, expired, or already used.
 */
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

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     summary: Invalidate a refresh token (and its session)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [refreshToken]
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       204:
 *         description: The session was invalidated (or was already gone).
 */
authRouter.post("/logout", async (req, res) => {
  const parsed = refreshSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  await logout(parsed.data.refreshToken);
  res.status(204).end();
});
