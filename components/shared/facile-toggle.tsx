"use client";

import { useEffect, useState } from "react";
import { ALargeSmall } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "vs-facile";

/** Mode Facile : texte et espacements agrandis (~15 %), persisté localement. */
export function FacileToggle({ className }: { className?: string }) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(document.documentElement.classList.contains("facile"));
  }, []);

  function toggle() {
    const next = !on;
    setOn(next);
    document.documentElement.classList.toggle("facile", next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {}
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label="Mode Facile — texte plus grand"
      title="Mode Facile : texte plus grand"
      className={cn(
        "inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500 active:scale-90",
        "border-white/20 text-white/80 hover:bg-white/10 hover:text-white",
        on && "bg-brand-gold-500/20 text-brand-gold-300 ring-1 ring-brand-gold-400/60",
        className
      )}
    >
      <ALargeSmall className="size-4" aria-hidden />
    </button>
  );
}
