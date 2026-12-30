export const MAX_MEDIA_SIZE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_MEDIA_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ALLOWED_MEDIA_EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Albums de la galerie publique (valeurs de MediaAsset.galleryCategory). */
export const GALLERY_CATEGORIES = [
  "equipe",
  "evenements",
  "priere",
  "communaute",
] as const;
export type GalleryCategory = (typeof GALLERY_CATEGORIES)[number];

export function isGalleryCategory(value: string): value is GalleryCategory {
  return (GALLERY_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Tag de cache des photos publiques de la galerie — à invalider via
 * revalidateTag() quand un média est uploadé, classé ou archivé.
 */
export const PUBLIC_GALLERY_TAG = "public-gallery";
