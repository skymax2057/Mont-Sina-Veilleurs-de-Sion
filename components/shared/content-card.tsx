import Link from "next/link";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n";
import type { ContentType } from "@prisma/client";

export const TYPE_LABELS: Record<ContentType, string> = {
  ANNONCE: "Annonce",
  EVENEMENT: "Événement",
  POSTER: "Affiche",
};

const TYPE_LABELS_I18N: Record<ContentType, [string, string]> = {
  ANNONCE: ["Annonce", "News"],
  EVENEMENT: ["Événement", "Event"],
  POSTER: ["Affiche", "Poster"],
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

export async function ContentCard({
  type,
  title,
  slug,
  summary,
  basePath,
  meta,
  imageUrl,
  imageAlt,
}: ContentCardProps) {
  const { lang } = await getI18n();

  return (
    <Link href={`${basePath}/${slug}`} className="group block h-full">
      <Card className="card-premium flex h-full flex-col overflow-hidden">
        {imageUrl ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-muted">
            <Image
              src={imageUrl}
              alt={imageAlt?.trim() || ""}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          </div>
        ) : (
          <div className="flex aspect-[16/9] w-full items-center justify-center bg-gradient-to-br from-brand-navy-800 to-brand-navy-900 text-brand-gold-300">
            <span className="font-display text-sm font-semibold uppercase tracking-[0.2em]">
              Veilleurs de Sion
            </span>
          </div>
        )}
        <CardHeader className="flex-1 pb-3">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="gold">{TYPE_LABELS_I18N[type][lang === "en" ? 1 : 0]}</Badge>
            {meta && (
              <span className="min-w-0 truncate text-right text-xs text-muted-foreground">{meta}</span>
            )}
          </div>
          <CardTitle className="mt-3 line-clamp-3 font-display text-lg leading-snug group-hover:text-brand-navy-700 dark:group-hover:text-brand-gold-300">
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent className="mt-auto space-y-3 pt-0">
          {summary && (
            <p className="line-clamp-3 text-sm leading-relaxed text-muted-foreground">
              {summary}
            </p>
          )}
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-navy-700 dark:text-brand-gold-300 transition-transform group-hover:translate-x-1">
            {lang === "en" ? "Read more" : "Lire la suite"}
            <span aria-hidden>→</span>
          </span>
        </CardContent>
      </Card>
    </Link>
  );
}
