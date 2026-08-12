import { describe, it, expect } from "vitest";
import express from "express";
import request from "supertest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { authRouter } from "../modules/auth/router.js";
import { prisma } from "../lib/prisma.js";

function buildApp() {
  const app = express();
  app.use(express.json());
  app.use("/auth", authRouter);
  return app;
}

const PASSWORD = "Password123!";

async function createTestUser(email = "auth-test@example.com") {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  return prisma.user.create({
    data: { email, name: "Auth Test", passwordHash, initials: "AT", color: "#1558D0" },
  });
}

describe("POST /auth/login", () => {
  it("returns 200 and a token pair for valid credentials", async () => {
    await createTestUser();
    const res = await request(buildApp())
      .post("/auth/login")
      .send({ email: "auth-test@example.com", password: PASSWORD });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("accessToken");
    expect(res.body).toHaveProperty("refreshToken");
    expect(res.body.user).toMatchObject({ email: "auth-test@example.com", name: "Auth Test" });
  });

  it("returns 401 for the wrong password", async () => {
    await createTestUser();
    const res = await request(buildApp())
      .post("/auth/login")
      .send({ email: "auth-test@example.com", password: "not-the-password" });

    expect(res.status).toBe(401);
  });
});

describe("POST /auth/refresh", () => {
  it("returns 200 and a rotated token pair for a valid refresh token", async () => {
    await createTestUser();
    const app = buildApp();
    const loginRes = await request(app)
      .post("/auth/login")
      .send({ email: "auth-test@example.com", password: PASSWORD });

    const res = await request(app)
      .post("/auth/refresh")
      .send({ refreshToken: loginRes.body.refreshToken });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("accessToken");
    expect(res.body).toHaveProperty("refreshToken");
    // Rotation: the old refresh token is invalidated the moment it's used.
    expect(res.body.refreshToken).not.toBe(loginRes.body.refreshToken);
  });

  it("returns 401 for an expired refresh token", async () => {
    // jsonwebtoken rejects a negative `expiresIn` as already expired, without
    // needing to wait out a real TTL.
    const expiredToken = jwt.sign({ sid: "does-not-matter" }, process.env.JWT_REFRESH_SECRET!, {
      expiresIn: -10,
    });

    const res = await request(buildApp())
      .post("/auth/refresh")
      .send({ refreshToken: expiredToken });

    expect(res.status).toBe(401);
  });
});

describe("POST /auth/logout", () => {
  // The route responds 204 (no content) rather than the 200 in the original
  // task list - see modules/auth/router.ts, which matches logout's
  // fire-and-forget semantics (there's nothing to return once the session's
  // Redis key is gone).
  it("returns 204 and invalidates the refresh token", async () => {
    await createTestUser();
    const app = buildApp();
    const loginRes = await request(app)
      .post("/auth/login")
      .send({ email: "auth-test@example.com", password: PASSWORD });

    const logoutRes = await request(app)
      .post("/auth/logout")
      .send({ refreshToken: loginRes.body.refreshToken });
    expect(logoutRes.status).toBe(204);

    const refreshRes = await request(app)
      .post("/auth/refresh")
      .send({ refreshToken: loginRes.body.refreshToken });
    expect(refreshRes.status).toBe(401);
  });
});
