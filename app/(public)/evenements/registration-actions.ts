"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { ROLES } from "@/lib/permissions";
import { registrationSchema } from "@/lib/validations/registration";
import { getEventRegistrationStats } from "@/lib/event-registrations";
import { sendNotificationEmail, getSiteUrl } from "@/lib/email";
import { isRateLimited } from "@/lib/rate-limit";

export type RegistrationState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
};

const CONSENT_VERSION = "v1";

/**
 * Inscription publique à un événement (US-14).
 * Vérifie : événement publié, inscription activée, pas commencé,
 * capacité non dépassée (inscrits + invités). Une inscription par
 * email et par événement ; ré-inscription possible après annulation.
 */
export async function registerForEvent(
  _prev: RegistrationState,
  formData: FormData
): Promise<RegistrationState> {
  const slug = String(formData.get("slug") ?? "");
  if (!slug) return { status: "error", message: "Événement introuvable." };

  const raw = {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    phone: formData.get("phone") || undefined,
    guests: formData.get("guests"),
    message: formData.get("message") || undefined,
    consent: formData.get("consent") === "on",
  };

  const parsed = registrationSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Merci de vérifier les champs du formulaire.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }
  const data = parsed.data;
  const email = data.email.toLowerCase().trim();

  // Résout l'événement via le slug public du contenu.
  const content = await prisma.content.findUnique({
    where: { slug },
    include: { event: true },
  });
  const event = content?.event;
  if (
    !content ||
    content.type !== "EVENEMENT" ||
    content.status !== "PUBLIE" ||
    content.archivedAt ||
    (content.expiresAt && content.expiresAt < new Date()) ||
    !event
  ) {
    return { status: "error", message: "Cet événement n'est plus disponible." };
  }
  if (!event.registrationEnabled || event.status !== "PLANIFIE" || event.startsAt <= new Date()) {
    return { status: "error", message: "Les inscriptions pour cet événement sont fermées." };
  }

  // Capacité : places occupées = inscrits confirmés + invités.
  if (event.capacity) {
    const stats = await getEventRegistrationStats(event.id);
    const needed = 1 + data.guests;
    if (stats.confirmedSeats + needed > event.capacity) {
      return {
        status: "error",
        message: "Cet événement est complet. Contactez-nous pour être prévenu d'une place.",
      };
    }
  }

  // Déjà inscrit et confirmé ?
  const existing = await prisma.eventRegistration.findUnique({
    where: { eventId_email: { eventId: event.id, email } },
  });
  if (existing?.status === "CONFIRME") {
    return {
      status: "success",
      message: "Vous êtes déjà inscrit(e) à cet événement avec cette adresse email.",
    };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip");

  // Anti-spam : 10 inscriptions par IP et par heure maximum.
  if (
    await isRateLimited({
      actions: ["event.registered"],
      ip,
      limit: 10,
      windowMinutes: 60,
    })
  ) {
    return {
      status: "error",
      message: "Trop d'inscriptions envoyées. Merci de réessayer plus tard.",
    };
  }

  await prisma.eventRegistration.upsert({
    where: { eventId_email: { eventId: event.id, email } },
    update: {
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone || null,
      guests: data.guests,
      message: data.message || null,
      status: "CONFIRME",
      consentAt: new Date(),
      consentVersion: CONSENT_VERSION,
      cancelledAt: null,
      cancelledById: null,
    },
    create: {
      eventId: event.id,
      firstName: data.firstName,
      lastName: data.lastName,
      email,
      phone: data.phone || null,
      guests: data.guests,
      message: data.message || null,
      status: "CONFIRME",
      consentAt: new Date(),
      consentVersion: CONSENT_VERSION,
    },
  });

  // Notifie le premier ACCUEILLANT actif (même convention que le contact).
  const acc = await prisma.userRole.findFirst({
    where: { role: { code: ROLES.ACCUEILLANT }, user: { status: "ACTIF" } },
    include: { user: { select: { id: true } } },
  });
  if (acc) {
    await prisma.notification.create({
      data: {
        recipientId: acc.user.id,
        type: "event.registration",
        entityType: "Event",
        entityId: event.id,
      },
    });
  }

  await sendNotificationEmail({
    subject: `Nouvelle inscription : ${content.title}`,
    heading: "Un participant vient de s'inscrire à un événement.",
    fields: [
      { label: "Événement", value: content.title },
      {
        label: "Date",
        value: event.startsAt.toLocaleString("fr-FR", {
          dateStyle: "long",
          timeStyle: "short",
        }),
      },
      {
        label: "Participant",
        value: `${data.firstName} ${data.lastName}`,
      },
      { label: "Email", value: email },
      { label: "Téléphone", value: data.phone ?? "Non renseigné" },
      { label: "Invités", value: String(data.guests) },
      {
        label: "Réinscription",
        value: existing ? "Oui (réactivation)" : "Non",
      },
    ],
    body: data.message,
    link: {
      href: `${getSiteUrl()}/contenus/${content.id}`,
      label: "Voir les inscriptions dans le dashboard",
    },
  });

  await writeAuditLog({
    actorId: null,
    action: "event.registered",
    entityType: "Event",
    entityId: event.id,
    metadata: { guests: data.guests, reactivated: Boolean(existing) },
    ip,
  });

  revalidatePath(`/evenements/${slug}`);

  return {
    status: "success",
    message: "Inscription confirmée ! Nous vous attendons avec joie.",
  };
}
