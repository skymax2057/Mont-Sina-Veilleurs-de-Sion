import type { MetadataRoute } from "next";

const BASE = process.env.AUTH_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/connexion",
          "/tableau-de-bord",
          "/personnes",
          "/contenus",
          "/administration",
          "/notifications",
          "/messages",
          "/parametres",
          "/api/",
          "/uploads/",
        ],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
  };
}
