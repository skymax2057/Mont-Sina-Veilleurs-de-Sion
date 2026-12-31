import { OG_SIZE, OgCard, ogResponse } from "@/lib/og";

export const alt = "Veilleurs de Sion — Église Sion";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  return ogResponse(
    <OgCard
      eyebrow="Veilleurs de Sion"
      title="Accueillir. Informer. Relier. Accompagner."
      meta="Le portail de la communauté — Libreville"
    />
  );
}
