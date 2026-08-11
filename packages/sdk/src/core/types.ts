import type { TypedContext } from "../context/ContextTypes";

/** Which of the three mounting strategies `WorkspaceSDK.embed()` should use. */
export type EmbedMode = "widget" | "panel" | "tab";

/**
 * Options passed to `WorkspaceSDK.embed()`. `context`, when given, is
 * resolved via `createContext()` (find-or-create) before the embed renders,
 * so the embed's header/body can show what conversation it's attached to.
 */
export type EmbedOptions = {
  mode: EmbedMode;
  context?: {
    entityType: string;
    entityId: string;
    entityName: string;
    metadata?: Record<string, unknown>;
  };
  theme?: ThemeOverrides;
};

/**
 * CSS-custom-property overrides for the embed's "chrome" (backgrounds,
 * borders, text, spacing/radii) so a host app can blend the embed into its
 * own visual design. `primary`/`secondary` are intentionally NOT settable —
 * see ThemeManager.ts for why.
 */
export type ThemeOverrides = {
  background?: string;
  surface?: string;
  card?: string;
  border?: string;
  text1?: string;
  text2?: string;
  text3?: string;
  radius?: string;
  spacing?: string;
  /**
   * Ignored on purpose — see ThemeManager's BRAND_COLORS comment. Present in
   * the type only so TypeScript flags a caller passing it, rather than
   * silently widening the type via an index signature.
   */
  primary?: never;
  secondary?: never;
};

/**
 * Loose shape of the Conversation object the backend's
 * `GET/POST /api/sdk/context...` endpoints return. Deliberately not bound
 * tightly to backend internals (Prisma model shape can evolve) — callers
 * that need more than these fields can read the extra properties off the
 * object at their own risk (hence the index signature).
 */
export type Conversation = {
  id: string;
  name: string;
  contextType: string;
  externalEntityId: string;
  context: Record<string, unknown> | null;
  createdAt: string;
  [key: string]: unknown;
};

export type SDKUser = {
  id: string;
  name: string;
  initials: string;
  color: string;
};

export type { TypedContext };
