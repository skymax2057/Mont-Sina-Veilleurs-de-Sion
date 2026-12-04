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
        "inline-flex h-9 w-9 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500",
        dark
          ? "border-white/20 text-white/80 hover:bg-white/10 hover:text-white"
          : "border-border bg-surface text-ink-secondary hover:bg-surface-muted hover:text-foreground",
        className
      )}
    >
      <Moon className="h-4 w-4 dark:hidden" aria-hidden />
      <Sun className="hidden h-4 w-4 dark:block" aria-hidden />
    </button>
  );
}
