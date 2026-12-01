import { NextResponse } from "next/server";
import { getPublishedContentBySlug } from "@/lib/content";

/**
 * GET /api/public/content/{slug}
 * Détail public d'un contenu publié (annonce, événement ou affiche).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const content = await getPublishedContentBySlug(slug);

  if (!content) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  return NextResponse.json({
    id: content.id,
    type: content.type,
    title: content.title,
    slug: content.slug,
    summary: content.summary,
    body: content.body,
    publishedAt: content.publishedAt,
    expiresAt: content.expiresAt,
    event: content.event
      ? {
          startsAt: content.event.startsAt,
          endsAt: content.event.endsAt,
          locationName: content.event.locationName,
          locationAddress: content.event.locationAddress,
          registrationEnabled: content.event.registrationEnabled,
          capacity: content.event.capacity,
        }
      : null,
  });
}
