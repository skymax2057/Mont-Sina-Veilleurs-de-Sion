export type Theme = "light" | "dark";

export const THEME_KEY = "vs-theme";

export function getTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {}
}

export function toggleTheme() {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}
