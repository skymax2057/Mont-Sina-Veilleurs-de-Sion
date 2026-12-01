import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ContentType } from "@prisma/client";

export const TYPE_LABELS: Record<ContentType, string> = {
  ANNONCE: "Annonce",
  EVENEMENT: "Événement",
  POSTER: "Affiche",
};

type ContentCardProps = {
  type: ContentType;
  title: string;
  slug: string;
  summary?: string | null;
  /** Préfixe de route : "/annonces", "/evenements", "/affiches" */
  basePath: string;
  /** Date ou info affichée en badge à droite (ex. date d'événement) */
  meta?: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
};

export function ContentCard({
  type,
  title,
  slug,
  summary,
  basePath,
  meta,
  imageUrl,
  imageAlt,
}: ContentCardProps) {
  return (
    <Link href={`${basePath}/${slug}`} className="group block h-full">
      <Card className="h-full overflow-hidden transition-shadow group-hover:shadow-md">
        {imageUrl && (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-50">
            <Image
              src={imageUrl}
              alt={imageAlt ?? ""}
              fill
              className="object-cover transition-transform group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          </div>
        )}
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="gold">{TYPE_LABELS[type]}</Badge>
            {meta && <span className="text-xs text-ink-secondary">{meta}</span>}
          </div>
          <CardTitle className="mt-2 text-lg leading-snug group-hover:text-brand-navy-700">
            {title}
          </CardTitle>
        </CardHeader>
        {summary && (
          <CardContent>
            <p className="line-clamp-3 text-sm leading-relaxed text-ink-secondary">
              {summary}
            </p>
          </CardContent>
        )}
      </Card>
    </Link>
  );
}
