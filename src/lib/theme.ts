// Applies the "theme" key of members.me's `settings` blob (PersonalSettings)
// by toggling the `.dark` class on <html> — see styles.css's `.dark { ... }`
// block for the token overrides that class activates. "system" follows
// prefers-color-scheme and re-applies live if the OS setting changes while
// the app is open.
export type ThemePreference = "light" | "dark" | "system";

let mediaQuery: MediaQueryList | null = null;
let mediaListener: ((e: MediaQueryListEvent) => void) | null = null;

function setDarkClass(dark: boolean) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", dark);
}

export function applyTheme(theme: ThemePreference) {
  if (typeof window === "undefined") return;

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
