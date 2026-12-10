import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  link?: { href: string; label: string };
  /** Sur fond sombre (navy) */
  dark?: boolean;
  align?: "left" | "center";
  className?: string;
};

/** En-tête de section : eyebrow or + titre serif + description + lien optionnel. */
export function SectionHeading({
  eyebrow,
  title,
  description,
  link,
  dark = false,
  align = "left",
  className,
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div className={cn(centered && "text-center", className)}>
      {eyebrow && (
        <p
          className={cn(
            "eyebrow",
            dark ? "text-brand-gold-300" : "text-brand-navy-700 dark:text-brand-gold-300",
            centered && "justify-center"
          )}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          "mt-4 font-display text-3xl font-semibold text-balance sm:text-4xl",
          dark ? "text-white" : "text-ink-900",
          centered && "mx-auto max-w-2xl"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 leading-relaxed",
            centered && "mx-auto max-w-2xl",
            dark ? "text-white/70" : "text-ink-secondary"
          )}
        >
          {description}
        </p>
      )}
      {link && (
        <Link
          href={link.href}
          className={cn(
            "mt-5 inline-flex items-center gap-1 text-sm font-semibold transition-all hover:gap-2",
            dark
              ? "text-brand-gold-300 hover:text-brand-gold-400"
              : "text-brand-navy-700 hover:text-brand-navy-500 dark:text-brand-gold-300"
          )}
        >
          {link.label}
          <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  );
}
