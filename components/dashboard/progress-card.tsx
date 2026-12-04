import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function ProgressCard({
  title,
  completed,
  total,
  href,
  emptyLabel = "Aucune donnée pour le moment.",
}: {
  title: string;
  completed: number;
  total: number;
  href?: string;
  emptyLabel?: string;
}) {
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const content = (
    <Card className="h-full border-border bg-surface">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyLabel}</p>
        ) : (
          <>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-surface-muted"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              aria-label={title}
            >
              <div
                className={cn("h-full rounded-full bg-gold-gradient transition-[width] duration-500")}
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3 text-sm">
              <span className="text-muted-foreground">
                {completed} sur {total} terminée{total > 1 ? "s" : ""}
              </span>
              <span className="font-semibold text-brand-navy-700 dark:text-brand-gold-300">{percent} %</span>
            </div>
          </>
        )}
        {href && (
          <Link
            href={href}
            className="mt-4 inline-flex text-sm font-semibold text-brand-navy-700 dark:text-brand-gold-300 hover:text-brand-navy-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold-500"
          >
            Voir le suivi →
          </Link>
        )}
      </CardContent>
    </Card>
  );

  return content;
}
