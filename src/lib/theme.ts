// Applies the "theme" key of members.me's `settings` blob (PersonalSettings)
// by toggling the `.dark` class on <html> — see styles.css's `.dark { ... }`
// block for the token overrides that class activates. "system" follows
// prefers-color-scheme and re-applies live if the OS setting changes while
// the app is open.
//
// localStorage (not the server) is the source of truth for the very first
// paint: initTheme() runs synchronously before the router renders (see
// routes/__root.tsx) so the correct class is already on <html> before any
// content paints — there's no server-fetched settings blob available that
// early. Once members.me resolves, routes/index.tsx re-applies the
// server-persisted preference, which then also updates localStorage via
// applyTheme() below, keeping the two in sync for next load.
export type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "theme";

let mediaQuery: MediaQueryList | null = null;
let mediaListener: ((e: MediaQueryListEvent) => void) | null = null;

function setDarkClass(dark: boolean) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", dark);
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function getTheme(): ThemePreference {
  if (typeof localStorage === "undefined") return "system";
  const stored = localStorage.getItem(STORAGE_KEY);
  return isThemePreference(stored) ? stored : "system";
}

export function applyTheme(theme: ThemePreference) {
  if (typeof window === "undefined") return;

  localStorage.setItem(STORAGE_KEY, theme);

  if (mediaQuery && mediaListener) {
    mediaQuery.removeEventListener("change", mediaListener);
    mediaQuery = null;
    mediaListener = null;
  }

  if (theme === "system") {
    mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setDarkClass(mediaQuery.matches);
    mediaListener = (e) => setDarkClass(e.matches);
    mediaQuery.addEventListener("change", mediaListener);
    return;
  }

  setDarkClass(theme === "dark");
}

// Called once, synchronously, before the router renders (see
// routes/__root.tsx) so the right theme class is already applied before
// first paint — prevents a flash of the wrong theme on load.
export function initTheme(): void {
  applyTheme(getTheme());
}
