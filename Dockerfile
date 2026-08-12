FROM node:20-alpine

WORKDIR /app

# Pin pnpm to the exact version CI uses (see CLAUDE.md's "pnpm version" CI
# gotcha) rather than whatever corepack would otherwise resolve.
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# src/lib/api.ts type-imports backend/src/trpc/router.ts for end-to-end tRPC
# types (see .github/workflows/ci.yml) - the full repo needs to be present
# for that import to resolve, even though `vite build` only erases it as a
# type-only import and never bundles backend runtime code.
COPY . .

# vite.config.ts's bundled TanStack Start/Nitro config defaults to the
# cloudflare-module preset (see its own comment) - that output is a
# Cloudflare Worker, not something `node` can run at all (it builds fine but
# the resulting index.mjs exits immediately without binding a port).
# node-server is the preset that actually produces a plain Node HTTP server.
ENV NITRO_PRESET=node-server
RUN pnpm build

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
