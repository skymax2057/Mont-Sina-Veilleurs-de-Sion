import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import type { Content, ContentType, Event, MediaAsset } from "@prisma/client";

export type PublicContent = Content & {
  event: Event | null;
  coverMedia: MediaAsset | null;
};

/**
 * Tag de cache des lectures publiques — à invalider via revalidateTag()
 * quand un contenu change de statut (publication, archivage…).
 */
export const PUBLIC_CONTENTS_TAG = "public-contents";
const PUBLIC_REVALIDATE_SECONDS = 60;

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

// Le cache de données sérialise les Date en chaînes ISO : on les réhydrate
// pour que les pages continuent de recevoir de vrais objets Date.
const DATE_KEYS = new Set([
  "publishedAt",
  "expiresAt",
  "archivedAt",
  "createdAt",
  "updatedAt",
  "startsAt",
  "endsAt",
  "lastLoginAt",
]);

function reviveDates<T>(value: T): T {
  if (Array.isArray(value)) return value.map(reviveDates) as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      out[key] =
        DATE_KEYS.has(key) && typeof v === "string"
          ? new Date(v)
          : reviveDates(v);
    }
    return out as T;
  }
  return value;
}

const cachedPublishedContents = unstable_cache(
  async (
    type: ContentType | undefined,
    take: number,
    upcoming: boolean | undefined
  ): Promise<PublicContent[]> => {
    const now = new Date();
    const rows = await prisma.content.findMany({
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
    return reviveDates(rows);
  },
  ["published-contents"],
  { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_CONTENTS_TAG] }
);

const cachedContentBySlug = unstable_cache(
  async (slug: string): Promise<PublicContent | null> => {
    const now = new Date();
    const row = await prisma.content.findFirst({
      where: {
        slug,
        ...BASE_WHERE,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      include: { event: true, coverMedia: true },
    });
    return row ? reviveDates(row) : null;
  },
  ["published-content-by-slug"],
  { revalidate: PUBLIC_REVALIDATE_SECONDS, tags: [PUBLIC_CONTENTS_TAG] }
);

/**
 * Contenus strictement publics : publiés, non archivés, non expirés.
 * Ne jamais exposer BROUILLON / A_VALIDER / ARCHIVE côté public.
 * Résultat mis en cache 60 s (tag PUBLIC_CONTENTS_TAG) pour éviter
 * une requête Neon à chaque affichage de page publique.
 */
export async function getPublishedContents({
  type,
  take = 20,
  upcoming,
}: PublishedFilter = {}): Promise<PublicContent[]> {
  return cachedPublishedContents(type, take, upcoming);
}

export async function getPublishedContentBySlug(
  slug: string
): Promise<PublicContent | null> {
  return cachedContentBySlug(slug);
}
