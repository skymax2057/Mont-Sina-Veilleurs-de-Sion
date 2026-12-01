"use client";

import { useTransition } from "react";
import { usePathname } from "next/navigation";
import { setLangAction } from "@/lib/i18n/actions";
import { LANGS, type Lang } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  lang,
  dark = false,
  redirectTo = "/",
}: {
  lang: Lang;
  dark?: boolean;
  redirectTo?: string;
}) {
  const [pending, startTransition] = useTransition();
  const pathname = usePathname();
  const target = redirectTo || pathname || "/";

  return (
    <div
      className={cn(
        "flex items-center gap-1 rounded-full border p-0.5 text-xs font-semibold",
        dark ? "border-white/20" : "border-slate-300 bg-white"
      )}
      role="group"
      aria-label="Choisir la langue / Choose language"
    >
      {LANGS.map((l) => (
        <form
          key={l.code}
          action={(fd) => startTransition(() => setLangAction(fd))}
        >
          <input type="hidden" name="lang" value={l.code} />
          <input type="hidden" name="redirectTo" value={target} />
          <button
            type="submit"
            disabled={pending || l.code === lang}
            className={cn(
              "rounded-full px-2.5 py-1 transition-colors",
              l.code === lang
                ? "bg-brand-gold-500 text-brand-navy-900"
                : dark
                  ? "text-white/70 hover:text-white"
                  : "text-ink-secondary hover:text-brand-navy-900"
            )}
            aria-pressed={l.code === lang}
          >
            {l.label}
          </button>
        </form>
      ))}
    </div>
  );
}
