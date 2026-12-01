import { prisma } from "@/lib/prisma";

// ---------- Inscriptions publiques aux événements (US-14) ----------

export type EventRegistrationStats = {
  confirmedCount: number; // nombre d'inscrits (hors invités)
  confirmedSeats: number; // inscrits + invités
  remaining: number | null; // null = capacité illimitée
};

/** Places occupées = inscrits confirmés + leurs invités. */
export async function getEventRegistrationStats(eventId: string): Promise<EventRegistrationStats> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { capacity: true },
  });
  const agg = await prisma.eventRegistration.aggregate({
    where: { eventId, status: "CONFIRME" },
    _count: { _all: true },
    _sum: { guests: true },
  });
  const confirmedCount = agg._count._all;
  const confirmedSeats = confirmedCount + (agg._sum.guests ?? 0);
  return {
    confirmedCount,
    confirmedSeats,
    remaining: event?.capacity ? Math.max(0, event.capacity - confirmedSeats) : null,
  };
}

export type EventRegistrationRow = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  guests: number;
  message: string | null;
  status: "CONFIRME" | "ANNULE";
  createdAt: Date;
  cancelledBy: { displayName: string } | null;
};

/** Liste back-office des inscriptions d'un événement (récentes d'abord). */
export async function listEventRegistrations(eventId: string): Promise<EventRegistrationRow[]> {
  return prisma.eventRegistration.findMany({
    where: { eventId },
    orderBy: { createdAt: "desc" },
    take: 500,
    include: { cancelledBy: { select: { displayName: true } } },
  });
}
