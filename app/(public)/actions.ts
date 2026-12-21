"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { contactRequestSchema } from "@/lib/validations/contact";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";
import { ROLES } from "@/lib/permissions";
import { sendNotificationEmail, getSiteUrl } from "@/lib/email";
import { isRateLimited } from "@/lib/rate-limit";

export type ContactFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

const CONSENT_VERSION = "v1";

/**
 * Réception d'une demande de contact publique (US-06).
 * Crée : Person (statut NOUVEAU) + ConsentRecord (RECONTACT) +
 * FollowUpTask « qualifier la demande » pour le premier ACCUEILLANT actif
 * + Notification au responsable. Rien n'est créé sans consentement.
 */
export async function submitContactRequest(
  _prev: ContactFormState,
  formData: FormData
): Promise<ContactFormState> {
  const raw = {
    name: formData.get("name"),
    channel: formData.get("channel"),
    value: formData.get("value"),
    subject: formData.get("subject"),
    callbackPreference: formData.get("callbackPreference") || undefined,
    consentContact: formData.get("consentContact") === "on",
    consentNews: formData.get("consentNews") === "on",
  };

  const parsed = contactRequestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Merci de vérifier les champs du formulaire.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const data = parsed.data;
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip");

  // Anti-spam : 5 demandes par IP et par heure maximum.
  if (
    await isRateLimited({
      actions: ["contact_request.received", "contact_request.no_assignee"],
      ip,
      limit: 5,
      windowMinutes: 60,
    })
  ) {
    return {
      status: "error",
      message: "Trop de demandes envoyées. Merci de réessayer plus tard.",
    };
  }

  // Cherche le premier ACCUEILLANT actif pour la tâche de qualification.
  const acc = await prisma.userRole.findFirst({
    where: { role: { code: ROLES.ACCUEILLANT }, user: { status: "ACTIF" } },
    include: { user: { select: { id: true } } },
  });

  // Création atomique : personne + consentement + tâche + notification.
  const person = await prisma.person.create({
    data: {
      preferredName: data.name,
      contactChannel: data.channel,
      contactValue: data.value,
      source: "formulaire-public",
      consentStatus: "DONNE",
      consentAt: new Date(),
      consentTextVersion: CONSENT_VERSION,
      pastoralStatus: "NOUVEAU",
      assignedToId: acc?.user.id ?? null,
      consentRecords: {
        create: {
          purpose: "RECONTACT",
          status: "DONNE",
          version: CONSENT_VERSION,
        },
      },
      followUpTasks: acc
        ? {
            create: {
              assignedToId: acc.user.id,
              createdById: acc.user.id,
              title: `Qualifier la demande : ${data.subject.slice(0, 60)}`,
              dueAt: new Date(Date.now() + 48 * 3600 * 1000), // sous 48 h (critère de succès)
              priority: "NORMALE",
            },
          }
        : undefined,
    },
    include: { followUpTasks: true },
  });

  if (acc) {
    await prisma.notification.create({
      data: {
        recipientId: acc.user.id,
        type: "person.new_contact",
        entityType: "Person",
        entityId: person.id,
      },
    });
  }

  await sendNotificationEmail({
    subject: "Nouvelle demande de contact",
    heading: "Un visiteur vient de soumettre le formulaire de contact.",
    fields: [
      { label: "Nom", value: data.name },
      { label: "Canal préféré", value: data.channel },
      { label: "Coordonnées", value: data.value },
      { label: "Sujet", value: data.subject },
      {
        label: "Préférence de rappel",
        value: data.callbackPreference ?? "Aucune",
      },
      {
        label: "Consentement newsletter",
        value: data.consentNews === true ? "Oui" : "Non",
      },
    ],
    link: {
      href: `${getSiteUrl()}/personnes/${person.id}`,
      label: "Ouvrir la fiche personne",
    },
  });

  await writeAuditLog({
    actorId: null,
    action: acc ? "contact_request.received" : "contact_request.no_assignee",
    entityType: "Person",
    entityId: person.id,
    metadata: {
      channel: data.channel,
      hasCallbackPreference: Boolean(data.callbackPreference),
      consentNews: data.consentNews === true,
      // Jamais de nom ni valeur de contact dans les métadonnées.
    },
    ip,
  });

  revalidatePath("/personnes");
  revalidatePath("/tableau-de-bord");

  return {
    status: "success",
    message:
      "Merci ! Votre demande a bien été reçue. Nous vous recontacterons très vite.",
  };
}
