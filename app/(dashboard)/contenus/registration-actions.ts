"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";

/**
 * Annule une inscription à un événement (US-14).
 * L'inscription reste en base (statut ANNULE) — jamais de suppression.
 */
export async function cancelRegistrationAction(
  registrationId: string,
  contentId: string
) {
  const user = await requirePermission(PERMISSIONS.REGISTRATIONS_WRITE);

  const reg = await prisma.eventRegistration.findUnique({
    where: { id: registrationId },
    include: { event: { select: { contentId: true } } },
  });
  if (!reg || reg.event.contentId !== contentId) return;
  if (reg.status === "ANNULE") return;

  await prisma.eventRegistration.update({
    where: { id: reg.id },
    data: { status: "ANNULE", cancelledAt: new Date(), cancelledById: user.id },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "event.registration_cancelled",
    entityType: "EventRegistration",
    entityId: reg.id,
    metadata: { eventId: reg.eventId },
  });

  revalidatePath(`/contenus/${contentId}`);
}
