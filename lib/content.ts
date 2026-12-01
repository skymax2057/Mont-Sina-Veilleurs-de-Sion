import { prisma } from "@/lib/prisma";
import type { Content, ContentType, Event, MediaAsset } from "@prisma/client";

export type PublicContent = Content & {
  event: Event | null;
  coverMedia: MediaAsset | null;
};

type PublishedFilter = {
  type?: ContentType;
  take?: number;
  /** Événements : true = à venir uniquement, false = passés, undefined = tous */
  upcoming?: boolean;
};

const BASE_WHERE = {
  status: "PUBLIE" as const,
  archivedAt: null,
};

/**
 * Contenus strictement publics : publiés, non archivés, non expirés.
 * Ne jamais exposer BROUILLON / A_VALIDER / ARCHIVE côté public.
 */
export async function getPublishedContents({
  type,
  take = 20,
  upcoming,
}: PublishedFilter = {}): Promise<PublicContent[]> {
  const now = new Date();
  return prisma.content.findMany({
    where: {
      ...BASE_WHERE,
      ...(type ? { type } : {}),
      // Un contenu expiré n'est plus visible publiquement.
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      ...(upcoming !== undefined && type === "EVENEMENT"
        ? { event: { startsAt: upcoming ? { gte: now } : { lt: now } } }
        : {}),
    },
    include: { event: true, coverMedia: true },
    orderBy:
      type === "EVENEMENT" && upcoming
        ? { event: { startsAt: "asc" } }
        : { publishedAt: "desc" },
    take,
  });
}

export async function getPublishedContentBySlug(
  slug: string
): Promise<PublicContent | null> {
  const now = new Date();
  return prisma.content.findFirst({
    where: {
      slug,
      ...BASE_WHERE,
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    include: { event: true, coverMedia: true },
  });
}
