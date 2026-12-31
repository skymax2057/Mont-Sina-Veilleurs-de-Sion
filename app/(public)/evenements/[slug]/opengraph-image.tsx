import { OG_SIZE, OgCard, ogResponse } from "@/lib/og";
import { getPublishedContentBySlug } from "@/lib/content";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateFR } from "@/lib/utils";

export const alt = "Événement — Veilleurs de Sion";
export const size = OG_SIZE;
export const contentType = "image/png";

type Props = { params: Promise<{ slug: string }> };

export default async function Image({ params }: Props) {
  const { slug } = await params;
  const content = await getPublishedContentBySlug(slug);

  if (!content || content.type !== "EVENEMENT") {
    return ogResponse(
      <OgCard eyebrow="Événement" title="Veilleurs de Sion" meta="Église Sion · Libreville" />
    );
  }

  const ev = content.event;
  const coverUrl = content.coverMedia ? mediaPublicUrl(content.coverMedia.storageKey) : null;
  const meta = ev
    ? [
        formatDateFR(ev.startsAt),
        ev.locationName ?? undefined,
      ]
        .filter(Boolean)
        .join(" · ")
    : content.publishedAt
      ? `Publié le ${formatDateFR(content.publishedAt)}`
      : undefined;

  return ogResponse(
    <OgCard
      eyebrow="Événement"
      title={content.title}
      meta={meta}
      imageUrl={coverUrl}
    />
  );
}
