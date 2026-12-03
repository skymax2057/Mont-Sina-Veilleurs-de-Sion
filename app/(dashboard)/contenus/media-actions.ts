"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/permissions";
import { PERMISSIONS } from "@/lib/permissions";
import { saveMediaUpload, type MediaUploadResult } from "@/lib/media-upload";

export type MediaFormState = MediaUploadResult;

/**
 * Upload d'un média via lib/storage (disque local par défaut,
 * S3 si configuré). L'alt text est exigé à la saisie et revérifié
 * avant publication (US-04).
 */
export async function uploadMediaAction(
  _prev: MediaFormState,
  formData: FormData
): Promise<MediaFormState> {
  const user = await requirePermission(PERMISSIONS.MEDIA_WRITE);
  return saveMediaUpload(user, formData);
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
