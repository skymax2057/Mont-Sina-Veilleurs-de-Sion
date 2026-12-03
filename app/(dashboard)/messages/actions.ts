"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { getSessionUser } from "@/lib/auth/permissions";
import { sendNotificationEmail, getSiteUrl } from "@/lib/email";

const messageSchema = z.object({
  recipientId: z.string().min(1, "Choisissez un destinataire."),
  subject: z.string().min(3, "Sujet trop court.").max(150),
  body: z.string().min(3, "Message trop court.").max(5000),
});

export type MessageFormState = {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

export async function sendMessageAction(
  _prev: MessageFormState,
  formData: FormData
): Promise<MessageFormState> {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");

  const parsed = messageSchema.safeParse({
    recipientId: formData.get("recipientId"),
    subject: formData.get("subject"),
    body: formData.get("body"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "Merci de vérifier les champs du formulaire.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }
  const data = parsed.data;

  if (data.recipientId === user.id) {
    return { status: "error", message: "Vous ne pouvez pas vous écrire à vous-même." };
  }

  const recipient = await prisma.user.findFirst({
    where: { id: data.recipientId, status: "ACTIF" },
    select: { id: true, displayName: true, email: true },
  });
  if (!recipient) {
    return { status: "error", message: "Destinataire introuvable ou inactif." };
  }

  const message = await prisma.message.create({
    data: {
      senderId: user.id,
      recipientId: recipient.id,
      subject: data.subject,
      body: data.body,
    },
  });

  await prisma.notification.create({
    data: {
      recipientId: recipient.id,
      type: "message.new",
      entityType: "Message",
      entityId: message.id,
    },
  });

  await sendNotificationEmail({
    subject: `Nouveau message : ${data.subject}`,
    heading: "Un message interne vient d'être envoyé.",
    fields: [
      { label: "De", value: user.name ?? user.email ?? user.id },
      { label: "À", value: recipient.displayName },
      { label: "Objet", value: data.subject },
    ],
    body: data.body,
    link: {
      href: `${getSiteUrl()}/messages/${message.id}`,
      label: "Ouvrir le message",
    },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "message.sent",
    entityType: "Message",
    entityId: message.id,
    // Jamais de sujet ni contenu dans les métadonnées.
  });

  revalidatePath("/messages");
  revalidatePath("/notifications");
  redirect("/messages?envoye=1");
}

export async function markMessageAsReadAction(messageId: string) {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  await prisma.message.updateMany({
    where: { id: messageId, recipientId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/messages");
}

export async function markAllMessagesAsReadAction() {
  const user = await getSessionUser();
  if (!user) redirect("/connexion");
  await prisma.message.updateMany({
    where: { recipientId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/messages");
}
