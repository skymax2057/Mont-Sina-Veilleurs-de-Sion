import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/shared/reveal";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.nav.galerie,
    description:
      "Les visages et les moments de la communauté de l'Église Mont-Sinaï : cultes, prière, événements et sourires partagés.",
  };
}

const PHOTOS = [
  { src: "/images/hero-accueil.jpg", altKey: "hero", span: "md:col-span-2 md:row-span-2" },
  { src: "/images/evenement-communaute.jpg", altKey: "communaute", span: "" },
  { src: "/images/priere-espoir.jpg", altKey: "priere", span: "" },
  { src: "/images/annonce-lumiere.jpg", altKey: "lumiere", span: "md:col-span-2" },
  { src: "/images/equipe-01.jpg", altKey: "portrait1", span: "" },
  { src: "/images/equipe-02.jpg", altKey: "portrait2", span: "" },
  { src: "/images/equipe-03.jpg", altKey: "portrait3", span: "" },
  { src: "/images/equipe-04.jpg", altKey: "portrait4", span: "" },
  { src: "/images/equipe-05.jpg", altKey: "portrait5", span: "" },
  { src: "/images/equipe-06.jpg", altKey: "portrait6", span: "" },
  { src: "/images/equipe-07.jpg", altKey: "portrait7", span: "md:col-span-2" },
];

const ALTS: Record<string, [string, string]> = {
  hero: [
    "Accueil chaleureux à l'Église Mont-Sinaï",
    "A warm welcome at Mont-Sinaï Church",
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

export default async function GaleriePage() {
  const { lang, t } = await getI18n();
  const g = t.galerie;

  return (
    <>
      <section className="bg-navy-gradient grain relative overflow-hidden py-20 text-center text-white">
        <div className="mx-auto max-w-3xl px-4">
          <p className="eyebrow justify-center text-brand-gold-300">{g.eyebrow}</p>
          <h1 className="mt-5 font-display text-4xl font-semibold sm:text-5xl">
            {g.title1} <span className="text-gold-gradient">{g.title2}</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-white/70">{g.desc}</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid auto-rows-[220px] grid-cols-2 gap-4 md:grid-cols-4">
          {PHOTOS.map((p, i) => (
            <Reveal key={p.src} delay={(i % 4) * 80} className={p.span}>
              <figure className="group relative h-full w-full overflow-hidden rounded-2xl bg-surface-50">
                <Image
                  src={p.src}
                  alt={ALTS[p.altKey][lang === "en" ? 1 : 0]}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-110"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-navy-900/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <figcaption className="absolute inset-x-0 bottom-0 translate-y-2 p-4 text-sm font-medium text-white opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                  {ALTS[p.altKey][lang === "en" ? 1 : 0]}
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
