## CI gotchas we have hit

### pnpm workspace.yaml
Never create a pnpm-workspace.yaml inside backend/ or any subdirectory. The
monorepo root already manages workspaces. A stray pnpm-workspace.yaml in a
subdirectory causes pnpm 9 to treat it as a workspace root and fail with
"packages field missing or empty".

### pnpm version
CI pins pnpm 9.15.9 via pnpm/action-setup@v3. Always verify locally using
`corepack pnpm@9.15.9` not whatever pnpm is on PATH, which may be a newer
version with different behaviour.
