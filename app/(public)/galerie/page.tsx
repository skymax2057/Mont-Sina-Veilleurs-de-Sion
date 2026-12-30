import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { GalleryMosaic, type GalleryPhoto } from "@/components/shared/gallery-mosaic";
import { PageHero } from "@/components/shared/page-hero";
import { getI18n } from "@/lib/i18n";
import { prisma } from "@/lib/prisma";
import { mediaPublicUrl } from "@/lib/storage";
import { isGalleryCategory, PUBLIC_GALLERY_TAG } from "@/lib/media-constants";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.nav.galerie,
    description:
      "Les visages et les moments de la communauté de l'Église Sion : cultes, prière, événements et sourires partagés.",
  };
}

const PHOTOS = [
  { src: "/images/hero-accueil.jpg", altKey: "hero", span: "md:col-span-2 md:row-span-2", category: "communaute" },
  { src: "/images/evenement-communaute.jpg", altKey: "communaute", span: "", category: "evenements" },
  { src: "/images/priere-espoir.jpg", altKey: "priere", span: "", category: "priere" },
  { src: "/images/annonce-lumiere.jpg", altKey: "lumiere", span: "md:col-span-2", category: "priere" },
  { src: "/images/equipe-01.jpg", altKey: "portrait1", span: "", category: "equipe" },
  { src: "/images/equipe-02.jpg", altKey: "portrait2", span: "", category: "equipe" },
  { src: "/images/equipe-03.jpg", altKey: "portrait3", span: "", category: "equipe" },
  { src: "/images/equipe-04.jpg", altKey: "portrait4", span: "", category: "equipe" },
  { src: "/images/equipe-05.jpg", altKey: "portrait5", span: "", category: "equipe" },
  { src: "/images/equipe-06.jpg", altKey: "portrait6", span: "", category: "equipe" },
  { src: "/images/equipe-07.jpg", altKey: "portrait7", span: "md:col-span-2", category: "equipe" },
];

const ALTS: Record<string, [string, string]> = {
  hero: [
    "Accueil chaleureux à l'Église Sion",
    "A warm welcome at Sion Church",
  ],
  communaute: [
    "Communauté réunie lors d'un événement",
    "Community gathered at an event",
  ],
  priere: [
    "Moment de prière et d'espérance",
    "A moment of prayer and hope",
  ],
  lumiere: [
    "Lumière et accueil dans la communauté",
    "Light and welcome in the community",
  ],
  portrait1: ["Portrait de la communauté — membre 1", "Community portrait — member 1"],
  portrait2: ["Portrait de la communauté — membre 2", "Community portrait — member 2"],
  portrait3: ["Portrait de la communauté — membre 3", "Community portrait — member 3"],
  portrait4: ["Portrait de la communauté — membre 4", "Community portrait — member 4"],
  portrait5: ["Portrait de la communauté — membre 5", "Community portrait — member 5"],
  portrait6: ["Portrait de la communauté — membre 6", "Community portrait — member 6"],
  portrait7: ["Portrait de la communauté — membre 7", "Community portrait — member 7"],
};

/** Motifs d'emprise de la mosaïque, répartis de façon déterministe. */
const SPAN_PATTERNS = [
  "md:col-span-2 md:row-span-2",
  "",
  "",
  "md:col-span-2",
  "",
  "",
  "",
  "",
];

/** Photos issues de la médiathèque (album renseigné, non archivées). */
const getGalleryPhotos = unstable_cache(
  async (): Promise<GalleryPhoto[]> => {
    try {
      const assets = await prisma.mediaAsset.findMany({
        where: { archivedAt: null, galleryCategory: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 60,
        select: { storageKey: true, altText: true, galleryCategory: true },
      });
      return assets.map((a, i) => {
        const cat = a.galleryCategory;
        return {
          src: mediaPublicUrl(a.storageKey),
          alt: a.altText,
          span: SPAN_PATTERNS[i % SPAN_PATTERNS.length],
          category:
            cat && isGalleryCategory(cat) ? cat : ("communaute" as const),
        };
      });
    } catch {
      return [];
    }
  },
  ["public-gallery-photos"],
  { revalidate: 300, tags: [PUBLIC_GALLERY_TAG] }
);

export default async function GaleriePage() {
  const { lang, t } = await getI18n();
  const g = t.galerie;

  // Photos de la médiathèque en premier, puis les visuels intégrés
  // (placeholders) pour que la galerie reste riche pendant la transition.
  const dbPhotos = await getGalleryPhotos();
  const fallbackPhotos: GalleryPhoto[] = PHOTOS.map((p) => ({
    src: p.src,
    alt: ALTS[p.altKey][lang === "en" ? 1 : 0],
    span: p.span,
    category: p.category,
  }));
  const photos: GalleryPhoto[] = [...dbPhotos, ...fallbackPhotos];

  return (
    <>
      <PageHero
        eyebrow={g.eyebrow}
        title={
          <>
            {g.title1} <span className="text-gold-gradient">{g.title2}</span>
          </>
        }
        description={g.desc}
        listen
        image="/images/equipe-04.jpg"
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.nav.galerie },
        ]}
      />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <GalleryMosaic photos={photos} labels={g} />
      </section>
    </>
  );
}
