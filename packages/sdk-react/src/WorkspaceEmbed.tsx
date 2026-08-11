import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import type { EmbedMode, ThemeOverrides } from "@workspace/sdk";
import { useWorkspace } from "./useWorkspace";

export type WorkspaceEmbedProps = {
  mode: EmbedMode;
  context?: {
    entityType: string;
    entityId: string;
    entityName: string;
    metadata?: Record<string, unknown>;
  };
  theme?: ThemeOverrides;
  className?: string;
  style?: CSSProperties;
};

/**
 * Mounts the SDK's embed (widget/panel/tab) into a ref'd container `<div>`.
 * For `mode: "widget"`, the SDK itself mounts to `document.body` regardless
 * of this container (see EmbedWidget.ts) — the container element still
 * exists here so hooks/refs/lifecycle stay uniform across all three modes.
 */
export function WorkspaceEmbed({ mode, context, theme, className, style }: WorkspaceEmbedProps) {
  const sdk = useWorkspace();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;

    // Takes `container` as a parameter (rather than closing over the outer
    // `container` directly) so TS's null-narrowing above actually applies at
    // the call site — narrowing a `const` doesn't propagate into a nested
    // function declaration's body.
    async function mount(el: HTMLDivElement) {
      if (context) {
        try {
          await sdk.createContext(
            context.entityType,
            context.entityId,
            context.entityName,
            context.metadata,
          );
        } catch (err) {
          console.error("[@workspace/sdk-react] createContext failed:", err);
        }
      }
      if (cancelled) return;

      const embed = sdk.embed(el, { mode, theme });
      if (theme) embed.applyTheme(theme);
    }

    void mount(container);

    return () => {
      cancelled = true;
      sdk.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    sdk,
    mode,
    theme,
    context?.entityType,
    context?.entityId,
    context?.entityName,
    context?.metadata,
  ]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ width: "100%", height: "100%", ...style }}
    />
  );
}
