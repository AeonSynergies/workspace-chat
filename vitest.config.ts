// Standalone from vite.config.ts on purpose: that file delegates to
// @lovable.dev/vite-tanstack-config's defineConfig, which bakes in
// TanStack Start/Nitro's SSR build and doesn't expose a `test` block to
// extend. Vitest only needs the same path alias resolution and JSX
// transform, so it gets its own minimal config instead.
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    // Scoped to the frontend's own tests - backend/ and packages/*/ are
    // separate projects with their own package.json and test runner (see
    // backend/vitest.config.ts), not part of this Vite app.
    include: ["src/tests/**/*.test.{ts,tsx}"],
    setupFiles: ["./src/tests/setup.ts"],
    css: false,
  },
});
