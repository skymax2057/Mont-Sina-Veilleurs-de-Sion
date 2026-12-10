import { Sparkle } from "lucide-react";
import { cn } from "@/lib/utils";

type MarqueeProps = {
  items: string[];
  className?: string;
  /** Couleur du texte : claire (sur fond sombre) ou encre */
  tone?: "light" | "dark";
};

/** Bandeau défilant infini (2 copies pour une boucle parfaite). */
export function Marquee({ items, className, tone = "dark" }: MarqueeProps) {
  const half = (key: string, hidden: boolean) => (
    <div key={key} className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <span key={`${key}-${i}`} className="flex items-center">
          <span
            className={cn(
              "whitespace-nowrap px-6 font-display text-lg font-medium tracking-wide sm:text-xl",
              tone === "light" ? "text-white/80" : "text-ink-900"
            )}
          >
            {item}
          </span>
          <Sparkle
            className={cn("size-4 shrink-0", tone === "light" ? "text-brand-gold-400" : "text-brand-gold-500")}
            aria-hidden
          />
        </span>
      ))}
    </div>
  );

  return (
    <div className={cn("relative overflow-hidden py-5", className)}>
      <div className="animate-marquee flex w-max">
        {half("a", false)}
        {half("b", true)}
      </div>
    </div>
  );
}
