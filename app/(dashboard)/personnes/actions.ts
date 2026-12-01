"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import type { PastoralStatus, TaskPriority } from "@prisma/client";

// ---------- Schémas ----------

const personSchema = z.object({
  firstName: z.string().max(80).optional().or(z.literal("")),
  lastName: z.string().max(80).optional().or(z.literal("")),
  preferredName: z.string().min(2, "Un nom ou pseudonyme est requis.").max(120),
  contactChannel: z.enum(["EMAIL", "TELEPHONE", "WHATSAPP", "AUTRE"]).optional().or(z.literal("")),
  contactValue: z.string().max(200).optional().or(z.literal("")),
  city: z.string().max(120).optional().or(z.literal("")),
  source: z.string().max(120).optional().or(z.literal("")),
  assignedToId: z.string().optional().or(z.literal("")),
  consentContact: z.preprocess((v) => v === "on" || v === true, z.boolean()),
  consentNews: z.preprocess((v) => v === "on" || v === true, z.boolean()),
  consentVersion: z.string().max(20).optional(),
});

const interactionSchema = z.object({
  personId: z.string(),
  type: z.string().min(2).max(60),
  summary: z.string().min(3, "Décrivez l'interaction.").max(4000),
  visibilityScope: z.string().max(60).optional(),
});

const taskSchema = z.object({
  personId: z.string(),
  title: z.string().min(3).max(200),
  dueAt: z.string().min(4, "Une échéance est requise."),
  priority: z.enum(["BASSE", "NORMALE", "HAUTE", "URGENTE"]).default("NORMALE"),
  assignedToId: z.string().optional().or(z.literal("")),
});

const statusSchema = z.object({
  personId: z.string(),
  status: z.enum(["NOUVEAU", "PREMIER_CONTACT", "EN_ACCOMPAGNEMENT", "ACTIF", "A_REPRENDRE", "ARCHIVE"]),
});

// ---------- Person ----------

export async function createPersonAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.PEOPLE_WRITE);
  const parsed = personSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) redirect("/personnes/nouveau?erreur=champs");
  const d = parsed.data;

  // Consentement obligatoire pour créer une fiche (règle du parcours A).
  if (!d.consentContact) redirect("/personnes/nouveau?erreur=consentement");

  const version = d.consentVersion || "v1";
  const person = await prisma.person.create({
    data: {
      firstName: d.firstName || null,
      lastName: d.lastName || null,
      preferredName: d.preferredName,
      contactChannel: d.contactChannel || null,
      contactValue: d.contactValue || null,
      city: d.city || null,
      source: d.source || "saisie-manuelle",
      pastoralStatus: "NOUVEAU",
      assignedToId: d.assignedToId || user.id,
      consentStatus: "DONNE",
      consentAt: new Date(),
      consentTextVersion: version,
      consentRecords: {
        create: [
          { purpose: "RECONTACT", status: "DONNE", version },
          ...(d.consentNews
            ? [{ purpose: "NEWSLETTER" as const, status: "DONNE" as const, version }]
            : []),
        ],
      },
    },
  });

  await writeAuditLog({
    actorId: user.id,
    action: "person.created",
    entityType: "Person",
    entityId: person.id,
    metadata: { source: person.source },
  });

  revalidatePath("/personnes");
  redirect(`/personnes/${person.id}`);
}

export async function updatePastoralStatusAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.PEOPLE_WRITE);
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const { personId, status } = parsed.data;

  const person = await prisma.person.findUnique({ where: { id: personId } });
  if (!person) return;

  await prisma.person.update({
    where: { id: personId },
    data: { pastoralStatus: status as PastoralStatus },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "person.status_changed",
    entityType: "Person",
    entityId: personId,
    metadata: { from: person.pastoralStatus, to: status },
  });
  revalidatePath(`/personnes/${personId}`);
  revalidatePath("/personnes");
}

export async function archivePersonAction(personId: string) {
  const user = await requirePermission(PERMISSIONS.PEOPLE_WRITE);
  const person = await prisma.person.findUnique({ where: { id: personId } });
  if (!person || person.archivedAt) return;

  await prisma.person.update({
    where: { id: personId },
    data: { archivedAt: new Date(), pastoralStatus: "ARCHIVE" },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "person.archived",
    entityType: "Person",
    entityId: personId,
  });
  revalidatePath("/personnes");
  redirect("/personnes");
}

// ---------- Interactions (notes privées) ----------

export async function addInteractionAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.INTERACTIONS_WRITE);
  const parsed = interactionSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const d = parsed.data;

  const person = await prisma.person.findUnique({ where: { id: d.personId } });
  if (!person || person.archivedAt) return;

  await prisma.interaction.create({
    data: {
      personId: d.personId,
      authorId: user.id,
      type: d.type,
      occurredAt: new Date(),
      summary: d.summary,
      visibilityScope: d.visibilityScope || "EQUIPE_SUIVI",
    },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "interaction.created",
    entityType: "Interaction",
    entityId: d.personId, // entité racine = personne (pas de résumé dans l'audit)
  });
  revalidatePath(`/personnes/${d.personId}`);
}

// ---------- Tâches de suivi ----------

export async function createTaskAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.TASKS_WRITE);
  const parsed = taskSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const d = parsed.data;

  const person = await prisma.person.findUnique({ where: { id: d.personId } });
  if (!person || person.archivedAt) return;

  const assigneeId = d.assignedToId || user.id;
  await prisma.followUpTask.create({
    data: {
      personId: d.personId,
      assignedToId: assigneeId,
      createdById: user.id,
      title: d.title,
      dueAt: new Date(d.dueAt),
      priority: d.priority as TaskPriority,
    },
  });
  if (assigneeId !== user.id) {
    await prisma.notification.create({
      data: {
        recipientId: assigneeId,
        type: "task.assigned",
        entityType: "Person",
        entityId: d.personId,
      },
    });
  }
  await writeAuditLog({
    actorId: user.id,
    action: "task.created",
    entityType: "FollowUpTask",
    entityId: d.personId,
  });
  revalidatePath(`/personnes/${d.personId}`);
  revalidatePath("/tableau-de-bord");
}

export async function setTaskStatusAction(formData: FormData) {
  const user = await requirePermission(PERMISSIONS.TASKS_WRITE);
  const taskId = String(formData.get("taskId") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!taskId || !["A_FAIRE", "EN_COURS", "TERMINEE", "ANNULEE"].includes(status)) return;

  const task = await prisma.followUpTask.findUnique({ where: { id: taskId } });
  if (!task) return;

  await prisma.followUpTask.update({
    where: { id: taskId },
    data: {
      status: status as "A_FAIRE" | "EN_COURS" | "TERMINEE" | "ANNULEE",
      completedAt: status === "TERMINEE" ? new Date() : null,
    },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "task.status_changed",
    entityType: "FollowUpTask",
    entityId: taskId,
    metadata: { to: status },
  });
  revalidatePath(`/personnes/${task.personId}`);
  revalidatePath("/tableau-de-bord");
}
