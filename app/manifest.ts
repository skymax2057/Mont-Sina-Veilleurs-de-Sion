import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Veilleurs de Sion — Église Sion",
    short_name: "Veilleurs de Sion",
    id: "/",
    scope: "/",
    description:
      "Accueillir. Informer. Relier. Accompagner. Le portail de la communauté Sion.",
    start_url: "/",
    display: "standalone",
    background_color: "#071B4A",
    theme_color: "#071B4A",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
