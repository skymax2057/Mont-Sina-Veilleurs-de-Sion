import { prisma } from "@/lib/prisma";

/** Convertit un titre en slug URL-safe, sans accents. */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

/** Retourne un slug unique en base (suffixe -2, -3…). */
export async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || "contenu";
  for (let i = 1; i <= 100; i++) {
    const slug = i === 1 ? root : `${root}-${i}`;
    const exists = await prisma.content.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!exists) return slug;
  }
  throw new Error("Impossible de générer un slug unique");
}
