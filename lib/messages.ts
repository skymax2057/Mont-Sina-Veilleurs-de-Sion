import { prisma } from "@/lib/prisma";

// ---------- Messagerie interne (P2) ----------
// Tout utilisateur authentifié de l'espace équipe peut écrire à un autre.

export async function listInbox(userId: string, filter: "tous" | "non_lus" = "tous") {
  return prisma.message.findMany({
    where: {
      recipientId: userId,
      ...(filter === "non_lus" ? { readAt: null } : {}),
    },
    include: {
      sender: { select: { displayName: true } },
    },
    orderBy: [{ readAt: "asc" }, { createdAt: "desc" }],
    take: 100,
  });
}

export async function unreadMessageCount(userId: string) {
  return prisma.message.count({ where: { recipientId: userId, readAt: null } });
}

export async function getMessageForUser(id: string, userId: string) {
  const message = await prisma.message.findUnique({
    where: { id },
    include: {
      sender: { select: { id: true, displayName: true } },
      recipient: { select: { id: true, displayName: true } },
    },
  });
  if (!message) return null;
  // Seuls l'expéditeur et le destinataire peuvent lire le message.
  if (message.senderId !== userId && message.recipientId !== userId) return null;
  return message;
}

/** Destinataires possibles : utilisateurs actifs, hors soi. */
export async function listMessageRecipients(userId: string) {
  return prisma.user.findMany({
    where: { status: "ACTIF", id: { not: userId } },
    select: { id: true, displayName: true, email: true },
    orderBy: { displayName: "asc" },
  });
}
