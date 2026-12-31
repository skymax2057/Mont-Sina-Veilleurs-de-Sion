import Link from "next/link";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon,
  href,
  disabled = false,
  hint,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  href?: string;
  disabled?: boolean;
  hint?: string;
}) {
  const content = (
    <Card
      className={cn(
        "card-premium flex h-full items-start gap-4 border-border bg-surface p-5",
        href && !disabled && "group cursor-pointer",
        disabled && "opacity-70"
      )}
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-gold-100 dark:bg-brand-gold-500/10 text-brand-navy-700 dark:text-brand-gold-300 transition-transform group-hover:scale-105">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 font-display text-3xl font-semibold text-foreground">{value}</p>
        {hint && <p className="mt-1 truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </Card>
  );

  if (!href || disabled) return content;
  return (
    <Link href={href} className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500">
      {content}
    </Link>
  );
}
