"use server";

import { randomUUID } from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";

const MAX_SIZE = 5 * 1024 * 1024; // 5 Mo
const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type MediaFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  mediaId?: string;
};

/**
 * Upload d'un média vers public/uploads (stockage disque local — solution
 * de développement ; prévoir stockage objet/S3 en production).
 * L'alt text est exigé à la saisie et revérifié avant publication (US-04).
 */
export async function uploadMediaAction(
  _prev: MediaFormState,
  formData: FormData
): Promise<MediaFormState> {
  const user = await requirePermission(PERMISSIONS.MEDIA_WRITE);

  const file = formData.get("file");
  const altText = String(formData.get("altText") ?? "").trim();
  const copyrightNote = String(formData.get("copyrightNote") ?? "").trim();

  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Merci de sélectionner un fichier image." };
  }
  if (!ALLOWED_MIME[file.type]) {
    return { status: "error", message: "Format non supporté (JPEG, PNG ou WebP)." };
  }
  if (file.size > MAX_SIZE) {
    return { status: "error", message: "Le fichier dépasse 5 Mo." };
  }
  if (altText.length < 3) {
    return { status: "error", message: "Le texte alternatif est obligatoire." };
  }

  const ext = ALLOWED_MIME[file.type];
  const storageKey = `uploads/${randomUUID()}.${ext}`;
  const absPath = path.join(process.cwd(), "public", storageKey);

  await mkdir(path.dirname(absPath), { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(absPath, buffer);

  const media = await prisma.mediaAsset.create({
    data: {
      storageKey,
      mimeType: file.type,
      sizeBytes: file.size,
      altText,
      copyrightNote: copyrightNote || null,
      uploadedById: user.id,
    },
  });

  await writeAuditLog({
    actorId: user.id,
    action: "media.uploaded",
    entityType: "MediaAsset",
    entityId: media.id,
    metadata: { mimeType: file.type, sizeBytes: file.size },
  });

  revalidatePath("/contenus");
  return { status: "success", message: "Visuel ajouté.", mediaId: media.id };
}

/** Met à jour l'alt text et la note de droits d'un média existant. */
export async function updateMediaAltTextAction(
  mediaId: string,
  altText: string,
  copyrightNote?: string
) {
  const user = await requirePermission(PERMISSIONS.MEDIA_WRITE);
  if (altText.trim().length < 3) return;

  await prisma.mediaAsset.update({
    where: { id: mediaId },
    data: { altText: altText.trim(), copyrightNote: copyrightNote?.trim() || null },
  });
  await writeAuditLog({
    actorId: user.id,
    action: "media.alt_text_updated",
    entityType: "MediaAsset",
    entityId: mediaId,
  });
  revalidatePath("/contenus");
}
