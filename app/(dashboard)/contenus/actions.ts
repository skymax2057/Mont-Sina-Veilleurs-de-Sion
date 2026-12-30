"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission, hasPermission } from "@/lib/auth/permissions";
import { uniqueSlug } from "@/lib/slug";
import { PERMISSIONS } from "@/lib/permissions";
import { PUBLIC_CONTENTS_TAG } from "@/lib/content";
import type { ContentStatus, ContentType, Prisma } from "@prisma/client";

// ---------- Schémas de validation ----------

const contentSchema = z.object({
  id: z.string().optional(),
  type: z.enum(["ANNONCE", "EVENEMENT", "POSTER"]),
  title: z.string().min(3, "Le titre est trop court.").max(200),
  category: z.string().max(80).optional().or(z.literal("")),
  summary: z.string().max(500).optional().or(z.literal("")),
  body: z.string().max(20000).optional().or(z.literal("")),
  expiresAt: z.string().optional().or(z.literal("")),
  // Champs événement (utilisés si type = EVENEMENT)
  startsAt: z.string().optional().or(z.literal("")),
  endsAt: z.string().optional().or(z.literal("")),
  locationName: z.string().max(200).optional().or(z.literal("")),
  locationAddress: z.string().max(300).optional().or(z.literal("")),
  coverMediaId: z.string().optional().or(z.literal("")),
  registrationEnabled: z.preprocess(
    (v) => v === "on" || v === true || v === "true",
    z.boolean()
  ),
  capacity: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().int().min(1).max(100000).nullable()
  ),
});

export type ContentFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[]>;
  contentId?: string;
};

function parseOptionalDate(value?: string): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

// ---------- Helpers internes ----------

async function recordTransition(
  contentId: string,
  from: ContentStatus,
  to: ContentStatus,
  actorId: string,
  note?: string
) {
  await prisma.contentStatusHistory.create({
    data: { contentId, fromStatus: from, toStatus: to, actorId, note },
  });
}

async function notifyAuthor(
  authorId: string,
  actorId: string,
  type: string,
  entityId: string
) {
  if (authorId === actorId) return;
  await prisma.notification.create({
    data: { recipientId: authorId, type, entityType: "Content", entityId },
  });
}

async function saveEventFields(
  contentId: string,
  data: z.infer<typeof contentSchema>
) {
  const startsAt = parseOptionalDate(data.startsAt);
  if (!startsAt) return; // un événement sans date n'est pas créé
  await prisma.event.upsert({
    where: { contentId },
    update: {
      startsAt,
      endsAt: parseOptionalDate(data.endsAt),
      locationName: data.locationName || null,
      locationAddress: data.locationAddress || null,
      registrationEnabled: data.registrationEnabled ?? false,
      capacity: data.capacity ?? null,
    },
    create: {
      contentId,
      startsAt,
      endsAt: parseOptionalDate(data.endsAt),
      locationName: data.locationName || null,
      locationAddress: data.locationAddress || null,
      registrationEnabled: data.registrationEnabled ?? false,
      capacity: data.capacity ?? null,
      status: "PLANIFIE",
    },
  });
}

function buildContentData(data: z.infer<typeof contentSchema>) {
  return {
    type: data.type as ContentType,
    title: data.title,
    category: data.category || null,
    summary: data.summary || null,
    body: data.body || null,
    expiresAt: parseOptionalDate(data.expiresAt),
    coverMediaId: data.coverMediaId || null,
  } satisfies Prisma.ContentUncheckedUpdateInput;
}

// ---------- Actions publiques du module ----------

export async function createContentAction(
  _prev: ContentFormState,
  formData: FormData
): Promise<ContentFormState> {
  const user = await requirePermission(PERMISSIONS.CONTENT_WRITE);
  const parsed = contentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      status: "error",
      message: "Merci de vérifier les champs du formulaire.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }
  const data = parsed.data;
  const slug = await uniqueSlug(data.title);

  const content = await prisma.content.create({
    data: {
      ...buildContentData(data),
      slug,
      status: "BROUILLON",
      authorId: user.id,
    },
  });
  if (data.type === "EVENEMENT") await saveEventFields(content.id, data);

  await recordTransition(content.id, "BROUILLON", "BROUILLON", user.id, "Création du brouillon");
  await writeAuditLog({
    actorId: user.id,
    action: "content.created",
    entityType: "Content",
    entityId: content.id,
    metadata: { type: data.type },
  });

  revalidateTag(PUBLIC_CONTENTS_TAG);
  revalidatePath("/contenus");
  return { status: "success", message: "Brouillon créé.", contentId: content.id };
}

export async function updateContentAction(
  _prev: ContentFormState,
  formData: FormData
): Promise<ContentFormState> {
  const user = await requirePermission(PERMISSIONS.CONTENT_WRITE);
  const parsed = contentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success || !parsed.data.id) {
    return { status: "error", message: "Données invalides." };
  }
  const data = parsed.data;

  const content = await prisma.content.findUnique({ where: { id: data.id } });
  if (!content) return { status: "error", message: "Contenu introuvable." };

  // Seul l'auteur (ou un valideur) peut modifier ; uniquement hors PUBLIE/ARCHIVE.
  const isAuthor = content.authorId === user.id;
  const isReviewer = hasPermission(user, PERMISSIONS.CONTENT_PUBLISH);
  if (!isAuthor && !isReviewer) {
    return { status: "error", message: "Vous ne pouvez pas modifier ce contenu." };
  }
  if (!["BROUILLON", "REJETE", "A_VALIDER"].includes(content.status)) {
    return { status: "error", message: "Ce contenu n'est plus modifiable." };
  }

  await prisma.content.update({
    where: { id: content.id },
    data: { ...buildContentData(data), rejectionReason: null },
  });
  if (data.type === "EVENEMENT") await saveEventFields(content.id, data);

  await writeAuditLog({
    actorId: user.id,
    action: "content.updated",
    entityType: "Content",
    entityId: content.id,
  });

  revalidateTag(PUBLIC_CONTENTS_TAG);
  revalidatePath("/contenus");
  revalidatePath(`/contenus/${content.id}`);
  return { status: "success", message: "Contenu mis à jour.", contentId: content.id };
}

export async function submitForReviewAction(contentId: string) {
  const user = await requirePermission(PERMISSIONS.CONTENT_WRITE);
  const content = await prisma.content.findUnique({ where: { id: contentId } });
  if (!content) return;
  if (!["BROUILLON", "REJETE"].includes(content.status)) return;
  if (content.authorId !== user.id && !hasPermission(user, PERMISSIONS.CONTENT_PUBLISH)) return;

  await prisma.content.update({
    where: { id: contentId },
    data: { status: "A_VALIDER", rejectionReason: null },
  });
  await recordTransition(contentId, content.status, "A_VALIDER", user.id);
  await writeAuditLog({
    actorId: user.id,
    action: "content.submitted_review",
    entityType: "Content",
    entityId: contentId,
  });
  revalidateTag(PUBLIC_CONTENTS_TAG);
  revalidatePath("/contenus");
}

export async function publishContentAction(contentId: string) {
  const user = await requirePermission(PERMISSIONS.CONTENT_PUBLISH);
  const content = await prisma.content.findUnique({
    where: { id: contentId },
    include: { coverMedia: true },
  });
  if (!content || content.status !== "A_VALIDER") return;

  // US-04 : une affiche (ou tout contenu avec visuel) exige un alt text.
  if (content.coverMediaId) {
    const altText = content.coverMedia?.altText?.trim();
    if (!altText) {
      redirect(`/contenus/${contentId}?erreur=alt-text-requis`);
    }
  }

  await prisma.content.update({
    where: { id: contentId },
    data: {
      status: "PUBLIE",
      publishedAt: new Date(),
      reviewerId: user.id,
      rejectionReason: null,
    },
  });
  await recordTransition(contentId, "A_VALIDER", "PUBLIE", user.id);
  await notifyAuthor(content.authorId, user.id, "content.published", contentId);
  await writeAuditLog({
    actorId: user.id,
    action: "content.published",
    entityType: "Content",
    entityId: contentId,
  });
  revalidateTag(PUBLIC_CONTENTS_TAG);
  revalidatePath("/contenus");
  revalidatePath(`/contenus/${contentId}`);
  redirect(`/contenus/${contentId}`);
}

export async function rejectContentAction(contentId: string, formData: FormData) {
  const user = await requirePermission(PERMISSIONS.CONTENT_PUBLISH);
  const reason = String(formData.get("reason") ?? "").trim();
  if (reason.length < 5) {
    redirect(`/contenus/${contentId}?erreur=motif-requis`);
  }

  const content = await prisma.content.findUnique({ where: { id: contentId } });
  if (!content || content.status !== "A_VALIDER") return;

  await prisma.content.update({
    where: { id: contentId },
    data: { status: "REJETE", rejectionReason: reason },
  });
  await recordTransition(contentId, "A_VALIDER", "REJETE", user.id, reason);
  await notifyAuthor(content.authorId, user.id, "content.rejected", contentId);
  await writeAuditLog({
    actorId: user.id,
    action: "content.rejected",
    entityType: "Content",
    entityId: contentId,
    metadata: { hasReason: true }, // le motif reste sur le contenu, pas dupliqué dans l'audit
  });
  revalidateTag(PUBLIC_CONTENTS_TAG);
  revalidatePath("/contenus");
  revalidatePath(`/contenus/${contentId}`);
  redirect(`/contenus/${contentId}`);
}

export async function archiveContentAction(contentId: string) {
  const user = await requirePermission(PERMISSIONS.CONTENT_ARCHIVE);
  const content = await prisma.content.findUnique({ where: { id: contentId } });
  if (!content || content.status === "ARCHIVE") return;

  await prisma.content.update({
    where: { id: contentId },
    data: { status: "ARCHIVE", archivedAt: new Date() },
  });
  await recordTransition(contentId, content.status, "ARCHIVE", user.id);
  await writeAuditLog({
    actorId: user.id,
    action: "content.archived",
    entityType: "Content",
    entityId: contentId,
  });
  revalidateTag(PUBLIC_CONTENTS_TAG);
  revalidatePath("/contenus");
  revalidatePath(`/contenus/${contentId}`);
  redirect(`/contenus/${contentId}`);
}
