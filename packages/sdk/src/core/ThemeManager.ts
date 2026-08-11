import type { ThemeOverrides } from "./types";

// Confirmed from src/styles.css's light-theme `--primary`/`--secondary`
// values. These are the product's actual brand colors and are what make the
// embed visually recognizable as Workspace Chat inside a host page.
const BRAND_PRIMARY = "#1558D0";
const BRAND_SECONDARY = "#0F8A78";

// Default "chrome" tokens (backgrounds/borders/neutrals/spacing) — sane
// light-mode defaults a host app can override via ThemeOverrides. Brand
// colors are set separately below and are NOT part of the overridable set.
const DEFAULT_CHROME = {
  background: "#ffffff",
  surface: "#f7f8fa",
  card: "#ffffff",
  border: "#e2e5ea",
  text1: "#0f1115",
  text2: "#4b5563",
  text3: "#9aa1ac",
  radius: "12px",
  spacing: "8px",
};

const CSS_VAR_BY_KEY: Record<keyof typeof DEFAULT_CHROME, string> = {
  background: "--wcsdk-background",
  surface: "--wcsdk-surface",
  card: "--wcsdk-card",
  border: "--wcsdk-border",
  text1: "--wcsdk-text-1",
  text2: "--wcsdk-text-2",
  text3: "--wcsdk-text-3",
  radius: "--wcsdk-radius",
  spacing: "--wcsdk-spacing",
};

/**
 * Applies theme CSS custom properties as inline styles on an embed's root
 * element. Theming here is scoped to the host app's "chrome" — backgrounds,
 * borders, neutrals, spacing/radii — so the embed can blend into whatever
 * page it's mounted in.
 *
 * HARD RULE (enforced here, not just documented): brand primary/secondary
 * are never settable via ThemeOverrides. `#1558D0` (blue) and `#0F8A78`
 * (teal) are Workspace Chat's real brand colors and are what let a user
 * recognize the product inside someone else's page. Theme injection exists
 * so a host's chrome blends in, not so a host can white-label the product's
 * identity away. If a caller manages to pass `primary`/`secondary` anyway
 * (the type forbids it, but nothing stops a plain-JS caller or a loosely
 * typed wrapper), those keys are dropped here and a warning is logged
 * instead of applying them.
 */
export class ThemeManager {
  private current: ThemeOverrides = {};

  applyTheme(rootEl: HTMLElement, overrides: ThemeOverrides = {}): void {
    const safeOverrides = ThemeManager.stripBrandKeys(overrides);
    this.current = { ...this.current, ...safeOverrides };

    rootEl.style.setProperty("--wcsdk-brand-primary", BRAND_PRIMARY);
    rootEl.style.setProperty("--wcsdk-brand-secondary", BRAND_SECONDARY);

    for (const key of Object.keys(DEFAULT_CHROME) as (keyof typeof DEFAULT_CHROME)[]) {
      const value =
        (this.current as Record<string, string | undefined>)[key] ?? DEFAULT_CHROME[key];
      rootEl.style.setProperty(CSS_VAR_BY_KEY[key], value);
    }
  }

  getCurrent(): ThemeOverrides {
    return this.current;
  }

  private static stripBrandKeys(overrides: ThemeOverrides): ThemeOverrides {
    const asRecord = overrides as unknown as Record<string, unknown>;
    if ("primary" in asRecord || "secondary" in asRecord) {
      console.warn(
        "[@workspace/sdk] ThemeOverrides.primary/secondary are ignored — brand colors are not " +
          "customizable. See ThemeManager.ts for why.",
      );
    }
    const { primary: _primary, secondary: _secondary, ...rest } = asRecord;
    return rest as ThemeOverrides;
  }
}
