import { prisma } from "@/lib/prisma";
import type { PastoralStatus } from "@prisma/client";

export const PASTORAL_STATUS_LABELS: Record<PastoralStatus, string> = {
  NOUVEAU: "Nouveau",
  PREMIER_CONTACT: "Premier contact",
  EN_ACCOMPAGNEMENT: "En accompagnement",
  ACTIF: "Actif",
  A_REPRENDRE: "À reprendre",
  ARCHIVE: "Archivé",
};

export type PersonListItem = {
  id: string;
  displayName: string;
  contactChannel: string | null;
  pastoralStatus: PastoralStatus;
  source: string | null;
  assignedTo: { displayName: string } | null;
  createdAt: Date;
};

export async function listPersons(filters: {
  status?: PastoralStatus;
  q?: string;
} = {}) {
  return prisma.person.findMany({
    where: {
      archivedAt: null,
      ...(filters.status ? { pastoralStatus: filters.status } : {}),
      ...(filters.q
        ? {
            OR: [
              { firstName: { contains: filters.q, mode: "insensitive" } },
              { lastName: { contains: filters.q, mode: "insensitive" } },
              { preferredName: { contains: filters.q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { assignedTo: { select: { displayName: true } } },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
}

export async function getPersonDetail(id: string) {
  return prisma.person.findUnique({
    where: { id },
    include: {
      assignedTo: { select: { id: true, displayName: true } },
      consentRecords: { orderBy: { capturedAt: "desc" } },
      interactions: {
        orderBy: { occurredAt: "desc" },
        include: { author: { select: { displayName: true } } },
        take: 50,
      },
      followUpTasks: {
        orderBy: [{ status: "asc" }, { dueAt: "asc" }],
        include: {
          assignedTo: { select: { id: true, displayName: true } },
          createdBy: { select: { displayName: true } },
        },
      },
    },
  });
}

export async function listAssignableUsers() {
  return prisma.user.findMany({
    where: { status: "ACTIF" },
    select: { id: true, displayName: true, email: true },
    orderBy: { displayName: "asc" },
    take: 100,
  });
}
