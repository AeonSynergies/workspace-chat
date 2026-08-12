import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    globalSetup: [`${here}src/tests/globalSetup.ts`],
    setupFiles: [`${here}src/tests/setup.ts`],
    // Every test shares one Postgres/Redis instance and truncates between
    // tests (see tests/setup.ts) - running files in parallel would race that
    // truncation against another file's in-flight queries.
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 30000,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      exclude: ["src/tests/**", "prisma/**", "dist/**"],
    },
  },
});
