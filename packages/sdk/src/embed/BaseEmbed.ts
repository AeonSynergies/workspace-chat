import { ThemeManager } from "../core/ThemeManager";
import { renderContextCard } from "../context/ContextCard";
import type { TypedContext } from "../context/ContextTypes";
import type { SDKUser, ThemeOverrides } from "../core/types";

/**
 * Mounting strategy note (applies to EmbedWidget/EmbedPanel/EmbedTab):
 *
 * This SDK version mounts a plain `<div>` subtree directly into the host
 * page's DOM, styled via inline CSS custom properties (ThemeManager), rather
 * than an `<iframe>` pointing at a hosted embed-frame URL. Two reasons:
 *
 *  1. There's no deployed embed-frame HTML endpoint to point an iframe at in
 *     this environment/sandbox — building against one would mean building
 *     against a URL that doesn't exist yet.
 *  2. It's the simplest thing that makes the three embed modes structurally
 *     real (real mount/unmount lifecycle, real theming, real drag behavior
 *     for the widget) without requiring a live backend page.
 *
 * The tradeoff: no iframe isolation — the embed's DOM/CSS lives in the same
 * document as the host app, so host page styles could in principle leak in
 * (mitigated here by scoping everything through `--wcsdk-*` custom
 * properties and inline styles rather than relying on a stylesheet) and a
 * misbehaving host page could reach into the embed's DOM. iframe-based
 * isolation is the documented, intended follow-up (see README's Roadmap)
 * once there's a real hosted embed-frame endpoint to target — swapping the
 * mounting strategy later is meant to be transparent to `WorkspaceSDK`
 * consumers since it's all behind `.embed()`.
 *
 * Scope note: none of the three embed modes render live chat messages yet —
 * that needs either the full React app or a real remote UI embedded, which
 * is out of scope for this version. Each embed renders a header (drag
 * handle + context card) and a clearly-labeled placeholder body area
 * instead of faking a chat surface.
 */

export type BaseEmbedDeps = {
  themeManager: ThemeManager;
  getContext: () => TypedContext | Record<string, unknown> | null;
  getUser: () => SDKUser | null;
};

export abstract class BaseEmbed {
  protected root: HTMLDivElement;
  protected header: HTMLDivElement;
  protected contextSlot: HTMLDivElement;
  protected body: HTMLDivElement;
  protected deps: BaseEmbedDeps;
  private destroyed = false;

  constructor(deps: BaseEmbedDeps) {
    this.deps = deps;
    this.root = document.createElement("div");
    this.root.setAttribute("data-wcsdk-embed", "");
    this.root.style.boxSizing = "border-box";
    this.root.style.fontFamily =
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    this.root.style.background = "var(--wcsdk-background, #ffffff)";
    this.root.style.border = "1px solid var(--wcsdk-border, #e2e5ea)";
    this.root.style.borderRadius = "var(--wcsdk-radius, 12px)";
    this.root.style.overflow = "hidden";
    this.root.style.display = "flex";
    this.root.style.flexDirection = "column";

    this.header = document.createElement("div");
    this.header.style.display = "flex";
    this.header.style.alignItems = "center";
    this.header.style.justifyContent = "space-between";
    this.header.style.padding = "10px 12px";
    this.header.style.background = "var(--wcsdk-brand-primary)";
    this.header.style.color = "#ffffff";
    this.header.style.flexShrink = "0";

    const title = document.createElement("div");
    title.textContent = "Workspace Chat";
    title.style.fontWeight = "600";
    title.style.fontSize = "13px";
    this.header.appendChild(title);

    this.contextSlot = document.createElement("div");
    this.contextSlot.style.padding = "10px 12px";
    this.contextSlot.style.flexShrink = "0";

    this.body = document.createElement("div");
    this.body.style.flex = "1";
    this.body.style.overflow = "auto";
    this.body.style.padding = "12px";
    this.body.style.display = "flex";
    this.body.style.alignItems = "center";
    this.body.style.justifyContent = "center";
    this.body.style.textAlign = "center";
    this.body.style.color = "var(--wcsdk-text-2, #4b5563)";
    this.body.style.fontSize = "13px";

    this.root.appendChild(this.header);
    this.root.appendChild(this.contextSlot);
    this.root.appendChild(this.body);
  }

  /** Public so `WorkspaceSDK.setTheme()`/`embed({ theme })` can call it directly. */
  applyTheme(overrides?: ThemeOverrides): void {
    this.deps.themeManager.applyTheme(this.root, overrides);
  }

  /** Re-renders the context card and the placeholder body copy. */
  protected renderContent(): void {
    const context = this.deps.getContext();
    renderContextCard(this.contextSlot, context as TypedContext | null);

    const user = this.deps.getUser();
    const entityName =
      context && typeof context === "object" && "entityName" in context
        ? String((context as { entityName?: unknown }).entityName ?? "")
        : "";

    this.body.textContent = entityName
      ? `Workspace Chat — ${entityName} · connected as ${user?.name ?? "unknown user"}`
      : `Workspace Chat · connected as ${user?.name ?? "unknown user"}`;

    const note = document.createElement("div");
    note.style.marginTop = "6px";
    note.style.fontSize = "11px";
    note.style.color = "var(--wcsdk-text-3, #9aa1ac)";
    note.textContent = "Live chat rendering inside the embed is a follow-up — see README Roadmap.";
    this.body.appendChild(document.createElement("br"));
    this.body.appendChild(note);
  }

  /** Refresh the header/context/body without remounting. */
  refresh(): void {
    if (this.destroyed) return;
    this.renderContent();
  }

  abstract mount(target: HTMLElement | string): void;

  destroy(): void {
    this.destroyed = true;
    this.root.remove();
  }

  protected resolveTarget(target: HTMLElement | string): HTMLElement {
    if (typeof target === "string") {
      const el = document.querySelector(target);
      if (!(el instanceof HTMLElement)) {
        throw new Error(`[@workspace/sdk] embed target "${target}" did not resolve to an element`);
      }
      return el;
    }
    return target;
  }
}
