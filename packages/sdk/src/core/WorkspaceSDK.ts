import { AuthManager } from "./AuthManager";
import { ThemeManager } from "./ThemeManager";
import { EmbedWidget } from "../embed/EmbedWidget";
import { EmbedPanel } from "../embed/EmbedPanel";
import { EmbedTab } from "../embed/EmbedTab";
import type { BaseEmbed } from "../embed/BaseEmbed";
import type { Conversation, EmbedOptions, SDKUser, ThemeOverrides } from "./types";
import type { TypedContext } from "../context/ContextTypes";

export type WorkspaceSDKConfig = {
  apiKey: string;
  apiUrl: string;
  hostUserId: string;
  hostUserName?: string;
};

/**
 * Main entry point of `@workspace/sdk`. Constructs auth/theme managers,
 * performs the token exchange (lazily on first use, or eagerly via
 * `init()`), and mounts/tears down the embed modes.
 */
export class WorkspaceSDK {
  private config: WorkspaceSDKConfig;
  private auth = new AuthManager();
  private theme = new ThemeManager();
  private activeEmbed: BaseEmbed | null = null;
  private activeContext: TypedContext | Record<string, unknown> | null = null;
  private user: SDKUser | null = null;
  private initPromise: Promise<void> | null = null;

  constructor(config: WorkspaceSDKConfig) {
    if (!config.apiKey) throw new Error("[@workspace/sdk] apiKey is required");
    if (!config.apiUrl) throw new Error("[@workspace/sdk] apiUrl is required");
    if (!config.hostUserId) throw new Error("[@workspace/sdk] hostUserId is required");
    this.config = config;
  }

  /**
   * Runs the token exchange. Safe to call multiple times — concurrent calls
   * share one in-flight exchange, and once authenticated this is a no-op.
   * Not required to call directly: `embed()`/`getContext()`/`createContext()`
   * all call this internally on first use.
   */
  async init(): Promise<void> {
    if (this.auth.isAuthenticated()) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      const result = await this.auth.exchange(
        this.config.apiUrl,
        this.config.apiKey,
        this.config.hostUserId,
        this.config.hostUserName,
      );
      this.user = result.user;
    })();

    try {
      await this.initPromise;
    } finally {
      this.initPromise = null;
    }
  }

  /**
   * Fetch wrapper for the SDK's own authenticated API calls. On a 401, runs
   * the token exchange exactly once more and retries — mirrors the shape of
   * the main app's `fetchWithAuthRetry` (src/lib/api.ts), reimplemented
   * standalone since this package must not import from src/.
   */
  private async fetchWithAuthRetry(path: string, init?: RequestInit): Promise<Response> {
    await this.init();

    const doFetch = () => {
      const headers = new Headers(init?.headers);
      for (const [key, value] of Object.entries(this.auth.getAuthHeader())) {
        headers.set(key, value);
      }
      return fetch(`${this.config.apiUrl}${path}`, { ...init, headers });
    };

    const res = await doFetch();
    if (res.status !== 401) return res;

    // Re-run the exchange once (the SDK has no refresh-token endpoint of its
    // own to call — the exchange endpoint re-authenticates the host user).
    this.auth.clear();
    await this.init();
    return doFetch();
  }

  async getContext(entityType: string, entityId: string): Promise<Conversation | null> {
    const res = await this.fetchWithAuthRetry(
      `/api/sdk/context/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}`,
    );
    if (res.status === 404) return null;
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? `getContext failed (${res.status})`);
    }
    return (await res.json()) as Conversation;
  }

  async createContext(
    entityType: string,
    entityId: string,
    entityName: string,
    metadata?: Record<string, unknown>,
  ): Promise<{ conversation: Conversation; created: boolean }> {
    const res = await this.fetchWithAuthRetry(`/api/sdk/context`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, entityId, entityName, metadata }),
    });
    if (!res.ok) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      throw new Error(body?.error ?? `createContext failed (${res.status})`);
    }
    const result = (await res.json()) as { conversation: Conversation; created: boolean };
    this.activeContext = { entityType, entityId, entityName, ...metadata } as
      TypedContext | Record<string, unknown>;
    return result;
  }

  setTheme(overrides: ThemeOverrides): void {
    // Delegates to ThemeManager, which is also where the brand-color-
    // protection rule is enforced.
    this.activeEmbed?.applyTheme(overrides);
    // Even with no active embed yet, record it so a subsequent embed() call
    // picks it up.
    this.pendingTheme = overrides;
  }

  private pendingTheme: ThemeOverrides | undefined;

  /**
   * Mounts one of the three embed modes (dispatched on `options.mode`) into
   * `target`. If `options.context` is given, resolves it via
   * `createContext()` (find-or-create) before rendering so the embed's
   * header shows what it's attached to. Only one embed may be active per
   * `WorkspaceSDK` instance — a second call to `embed()` tears down the
   * previous one first.
   */
  embed(target: HTMLElement | string, options: EmbedOptions): EmbedWidget | EmbedPanel | EmbedTab {
    this.destroy();

    // Fire the auth exchange + context resolution in the background; the
    // embed itself mounts synchronously (placeholder content) and refreshes
    // once those resolve, so `embed()` can stay synchronous for callers
    // (matching the spec's non-Promise return type) instead of forcing every
    // caller to await a mount.
    void this.init().catch((err) => {
      console.error("[@workspace/sdk] auth exchange failed:", err);
    });

    if (options.context) {
      const { entityType, entityId, entityName, metadata } = options.context;
      void this.createContext(entityType, entityId, entityName, metadata)
        .then(() => embedInstance.refresh())
        .catch((err) => {
          console.error("[@workspace/sdk] createContext failed:", err);
        });
    }

    const deps = {
      themeManager: this.theme,
      getContext: () => this.activeContext,
      getUser: () => this.user,
    };

    let embedInstance: EmbedWidget | EmbedPanel | EmbedTab;
    switch (options.mode) {
      case "widget":
        embedInstance = new EmbedWidget(deps);
        break;
      case "panel":
        embedInstance = new EmbedPanel(deps);
        break;
      case "tab":
        embedInstance = new EmbedTab(deps);
        break;
      default:
        throw new Error(`[@workspace/sdk] unknown embed mode: ${String(options.mode)}`);
    }

    embedInstance.mount(target);
    const theme = options.theme ?? this.pendingTheme;
    if (theme) {
      embedInstance.applyTheme(theme);
    }

    this.activeEmbed = embedInstance;
    return embedInstance;
  }

  /** Tears down any currently mounted embed. Safe to call when none exists. */
  destroy(): void {
    this.activeEmbed?.destroy();
    this.activeEmbed = null;
  }
}
