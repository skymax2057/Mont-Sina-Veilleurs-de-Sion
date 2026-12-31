import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Conteneur standard des tableaux du dashboard : carte arrondie,
 * défilement horizontal sur mobile, en-tête de colonnes discret.
 */
export function TableCard({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "overflow-x-auto rounded-[1.75rem] border border-border bg-surface shadow-[0_1px_2px_rgba(7,27,74,0.04),0_8px_24px_-16px_rgba(7,27,74,0.12)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

/** Ligne d'en-tête standard des tableaux. */
export function TableHeadRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        "border-b border-border bg-surface-subtle/70 text-left text-xs uppercase tracking-wide text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}

/** Ligne de corps standard (filet bas + survol doux). */
export function TableBodyRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        "border-b border-border/70 transition-colors last:border-0 hover:bg-surface-muted/50",
        className
      )}
      {...props}
    />
  );
}
