import { createTRPCProxyClient, httpBatchLink } from "@trpc/client";
// Type-only import: no backend code is bundled into the frontend, only the
// router's inferred type shape (this is the standard tRPC monorepo pattern).
import type { AppRouter } from "../../backend/src/trpc/router";
import { getAccessToken } from "./auth";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000";

export const trpc = createTRPCProxyClient<AppRouter>({
  links: [
    httpBatchLink({
      url: `${API_URL}/trpc`,
      headers() {
        const token = getAccessToken();
        return token ? { authorization: `Bearer ${token}` } : {};
      },
    }),
  ],
});

export { API_URL };
