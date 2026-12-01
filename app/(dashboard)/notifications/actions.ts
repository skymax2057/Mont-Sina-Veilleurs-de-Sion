"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";

export async function markNotificationReadAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.NOTIFICATIONS_READ);
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  await prisma.notification.updateMany({
    where: { id, recipientId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/notifications");
  revalidatePath("/tableau-de-bord");
}

export async function markAllNotificationsReadAction() {
  const user = await requirePermission(PERMISSIONS.NOTIFICATIONS_READ);
  await prisma.notification.updateMany({
    where: { recipientId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/notifications");
  revalidatePath("/tableau-de-bord");
}
