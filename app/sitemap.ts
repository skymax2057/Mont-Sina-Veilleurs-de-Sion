import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const BASE = process.env.AUTH_URL ?? "http://localhost:3000";

const STATIC_ROUTES: { path: string; priority: number; freq: MetadataRoute.Sitemap[number]["changeFrequency"] }[] = [
  { path: "/", priority: 1, freq: "weekly" },
  { path: "/a-propos", priority: 0.8, freq: "monthly" },
  { path: "/evenements", priority: 0.9, freq: "weekly" },
  { path: "/annonces", priority: 0.8, freq: "weekly" },
  { path: "/affiches", priority: 0.7, freq: "weekly" },
  { path: "/galerie", priority: 0.6, freq: "monthly" },
  { path: "/faq", priority: 0.6, freq: "monthly" },
  { path: "/contact", priority: 0.7, freq: "monthly" },
];

const TYPE_SEGMENT: Record<string, string> = {
  ANNONCE: "annonces",
  EVENEMENT: "evenements",
  POSTER: "affiches",
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = STATIC_ROUTES.map((r) => ({
    url: `${BASE}${r.path}`,
    changeFrequency: r.freq,
    priority: r.priority,
  }));

  try {
    const now = new Date();
    const contents = await prisma.content.findMany({
      where: {
        status: "PUBLIE",
        archivedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      select: { slug: true, type: true, updatedAt: true },
      take: 500,
    });
    for (const c of contents) {
      const seg = TYPE_SEGMENT[c.type];
      if (!seg) continue;
      entries.push({
        url: `${BASE}/${seg}/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "weekly",
        priority: c.type === "EVENEMENT" ? 0.8 : 0.6,
      });
    }
  } catch {
    // DB indisponible : sitemap statique seul.
  }

  return entries;
}
