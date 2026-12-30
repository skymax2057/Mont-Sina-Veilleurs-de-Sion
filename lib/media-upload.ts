import { randomUUID } from "crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { putObject } from "@/lib/storage";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import type { SessionUser } from "@/lib/auth/permissions";
import {
  ALLOWED_MEDIA_EXTENSIONS,
  ALLOWED_MEDIA_MIME_TYPES,
  MAX_MEDIA_SIZE_BYTES,
  isGalleryCategory,
  PUBLIC_GALLERY_TAG,
} from "@/lib/media-constants";

export type MediaUploadResult = {
  status: "idle" | "success" | "error";
  message?: string;
  mediaId?: string;
};

/** Valide et persiste un média après contrôle d'autorisation effectué par l'appelant. */
export async function saveMediaUpload(
  user: SessionUser,
  formData: FormData
): Promise<MediaUploadResult> {
  const file = formData.get("file");
  const altText = String(formData.get("altText") ?? "").trim();
  const copyrightNote = String(formData.get("copyrightNote") ?? "").trim();
  const rawCategory = String(formData.get("galleryCategory") ?? "").trim();
  const galleryCategory = isGalleryCategory(rawCategory) ? rawCategory : null;

  if (!(file instanceof File) || file.size === 0) {
    return { status: "error", message: "Merci de sélectionner un fichier image." };
  }
  if (!ALLOWED_MEDIA_MIME_TYPES.includes(file.type as (typeof ALLOWED_MEDIA_MIME_TYPES)[number])) {
    return { status: "error", message: "Format non supporté (JPEG, PNG ou WebP)." };
  }
  if (file.size > MAX_MEDIA_SIZE_BYTES) {
    return { status: "error", message: "Le fichier dépasse 5 Mo." };
  }
  if (altText.length < 3) {
    return { status: "error", message: "Le texte alternatif est obligatoire." };
  }

  const ext = ALLOWED_MEDIA_EXTENSIONS[file.type];
  const storageKey = `uploads/${randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await putObject(storageKey, buffer, file.type);

  const media = await prisma.mediaAsset.create({
    data: {
      storageKey,
      mimeType: file.type,
      sizeBytes: file.size,
      altText,
      copyrightNote: copyrightNote || null,
      galleryCategory,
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

  revalidateTag(PUBLIC_GALLERY_TAG);
  revalidatePath("/contenus");
  revalidatePath("/medias");
  return { status: "success", message: "Visuel ajouté.", mediaId: media.id };
}
