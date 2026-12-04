import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANTS = {
  error: {
    className: "border-danger/25 bg-danger/10 text-danger",
    icon: AlertCircle,
  },
  success: {
    className: "border-success/25 bg-success/10 text-success",
    icon: CheckCircle2,
  },
  info: {
    className: "border-brand-navy-700/20 bg-brand-navy-700/5 text-brand-navy-700 dark:text-brand-gold-300",
    icon: Info,
  },
} as const;

export function StatusMessage({
  variant = "info",
  children,
  className,
  role,
}: {
  variant?: keyof typeof VARIANTS;
  children: ReactNode;
  className?: string;
  role?: "alert" | "status";
}) {
  const { className: variantClass, icon: Icon } = VARIANTS[variant];
  return (
    <div
      role={role ?? (variant === "error" ? "alert" : "status")}
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-sm",
        variantClass,
        className
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div className="min-w-0 leading-relaxed">{children}</div>
    </div>
  );
}
