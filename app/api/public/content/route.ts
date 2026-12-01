import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getPublishedContents } from "@/lib/content";

const querySchema = z.object({
  type: z.enum(["ANNONCE", "EVENEMENT", "POSTER"]).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  upcoming: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
});

/**
 * GET /api/public/content?type=EVENEMENT&limit=10&upcoming=true
 * Ne retourne que des contenus publiés — aucun brouillon, aucune donnée
 * pastorale, aucun auteur exposé.
 */
export async function GET(request: NextRequest) {
  const parsed = querySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_query", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { type, limit, upcoming } = parsed.data;
  const items = await getPublishedContents({
    type,
    take: limit,
    upcoming: type === "EVENEMENT" ? upcoming : undefined,
  });

  return NextResponse.json({
    items: items.map((c) => ({
      id: c.id,
      type: c.type,
      title: c.title,
      slug: c.slug,
      summary: c.summary,
      publishedAt: c.publishedAt,
      expiresAt: c.expiresAt,
      event: c.event
        ? {
            startsAt: c.event.startsAt,
            endsAt: c.event.endsAt,
            locationName: c.event.locationName,
            locationAddress: c.event.locationAddress,
            registrationEnabled: c.event.registrationEnabled,
          }
        : null,
    })),
  });
}
