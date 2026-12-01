import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS } from "@/lib/content-admin";
import type { ContentStatus } from "@prisma/client";

const VARIANTS: Record<ContentStatus, "outline" | "gold" | "success" | "danger" | "default"> = {
  BROUILLON: "outline",
  A_VALIDER: "gold",
  PUBLIE: "success",
  REJETE: "danger",
  ARCHIVE: "default",
};

export function StatusBadge({ status }: { status: ContentStatus }) {
  return <Badge variant={VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>;
}
