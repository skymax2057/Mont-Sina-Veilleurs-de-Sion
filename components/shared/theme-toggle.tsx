"use client";

import { Moon, Sun } from "lucide-react";
import { toggleTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ dark = false, className }: { dark?: boolean; className?: string }) {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Basculer entre le thème clair et le thème sombre"
      title="Thème clair / sombre"
      className={cn(
        "inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500 active:scale-90",
        dark
          ? "border-white/20 text-white/80 hover:bg-white/10 hover:text-white"
          : "border-border bg-surface text-ink-secondary hover:bg-surface-muted hover:text-foreground",
        className
      )}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        <Moon
          className="absolute size-4 transition-all duration-300 dark:scale-0 dark:-rotate-90 dark:opacity-0"
          aria-hidden
        />
        <Sun
          className="absolute size-4 scale-0 rotate-90 opacity-0 transition-all duration-300 dark:scale-100 dark:rotate-0 dark:opacity-100"
          aria-hidden
        />
      </span>
    </button>
  );
}
