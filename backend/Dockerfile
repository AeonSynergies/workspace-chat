FROM node:20-alpine

WORKDIR /app

# Pin pnpm to the exact version CI uses (see CLAUDE.md's "pnpm version" CI
# gotcha) rather than whatever corepack would otherwise resolve.
RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

# The Prisma client is generated into node_modules and isn't checked in -
# `pnpm build`'s tsc pass needs its types to compile src/lib/prisma.ts and
# every module that imports @prisma/client.
RUN pnpm exec prisma generate
RUN pnpm build

ENV NODE_ENV=production
EXPOSE 3001

CMD ["node", "dist/server.js"]
