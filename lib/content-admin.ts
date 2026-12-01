import { prisma } from "@/lib/prisma";
import type { ContentStatus, ContentType } from "@prisma/client";

export type ContentListItem = {
  id: string;
  title: string;
  slug: string;
  type: ContentType;
  category: string | null;
  status: ContentStatus;
  publishedAt: Date | null;
  expiresAt: Date | null;
  author: { displayName: string };
};

export type ContentFilters = {
  status?: ContentStatus;
  type?: ContentType;
};

/** Liste back-office : tous les statuts, y compris brouillons et archivés. */
export async function listContents(filters: ContentFilters = {}) {
  return prisma.content.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.type ? { type: filters.type } : {}),
    },
    include: { author: { select: { displayName: true } } },
    orderBy: [{ updatedAt: "desc" }],
    take: 100,
  });
}

export async function getContentForEdit(id: string) {
  return prisma.content.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, displayName: true } },
      statusHistory: {
        orderBy: { createdAt: "asc" },
        include: { actor: { select: { displayName: true } } },
      },
      event: true,
      coverMedia: true,
    },
  });
}

export const STATUS_LABELS: Record<ContentStatus, string> = {
  BROUILLON: "Brouillon",
  A_VALIDER: "À valider",
  PUBLIE: "Publié",
  REJETE: "Rejeté",
  ARCHIVE: "Archivé",
};
