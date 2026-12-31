import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/shared/reveal";
import { Parallax } from "@/components/shared/parallax";
import { PageHero } from "@/components/shared/page-hero";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getI18n } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.nav.aPropos,
    description:
      "Mission, valeurs et équipe de l'Église Sion — Centre d'Impact Mondial Prophétique. Un lieu d'accueil, d'écoute et d'accompagnement.",
  };
}

const EQUIPE_IMAGES = Array.from({ length: 7 }, (_, i) => `/images/equipe-0${i + 1}.jpg`);

// Teintes pastel en rotation — même langage que les cartes « promesse » d'accueil.
const CARD_TINTS = ["tint-gold", "tint-sky", "tint-olive", "tint-violet"];

export default async function AProposPage() {
  const { t } = await getI18n();
  const a = t.apropos;

  return (
    <>
      {/* Héros */}
      <PageHero
        eyebrow={a.eyebrow}
        title={
          <>
            {a.title1}{" "}
            <span className="text-gold-gradient">{a.titleAccueille}</span>,{" "}
            <span className="text-gold-gradient">{a.titleEcoute}</span>{" "}
            {a.titleEt}{" "}
            <span className="text-gold-gradient">{a.titleAccompagne}</span>
          </>
        }
        description={a.desc}
        listen
        image="/images/priere-espoir.jpg"
        imageClassName="opacity-30"
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.nav.aPropos },
        ]}
      />

      {/* Mission */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <p className="eyebrow text-brand-navy-700 dark:text-brand-gold-300">{a.missionEyebrow}</p>
            <h2 className="mt-4 font-display text-3xl font-semibold text-ink-900 sm:text-4xl">
              {a.missionTitle}
            </h2>
            <div className="mt-6 space-y-4 leading-relaxed text-ink-secondary">
              <p>{a.missionP1}</p>
              <p>{a.missionP2}</p>
            </div>
          </Reveal>
          <Reveal delay={150}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-[1.75rem] shadow-2xl shadow-brand-navy-900/20">
              <Parallax speed={0.12} className="absolute -inset-y-[12%] inset-x-0">
                <Image
                  src="/images/evenement-communaute.jpg"
                  alt={a.imgAlt}
                  fill
                  className="scale-110 object-cover"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                />
              </Parallax>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Valeurs */}
      <section className="bg-surface-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center text-brand-navy-700 dark:text-brand-gold-300">{a.valeursEyebrow}</p>
            <h2 className="mt-4 font-display text-3xl font-semibold text-ink-900 sm:text-4xl">
              {a.valeursTitle}
            </h2>
          </Reveal>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {a.valeurs.map(([titre, texte], i) => (
              <Reveal key={titre} delay={i * 100}>
                <div
                  className={cn(
                    "card-premium h-full rounded-[1.75rem] border border-border p-6 shadow-sm",
                    CARD_TINTS[i % CARD_TINTS.length]
                  )}
                >
                  <span className="font-display text-3xl text-brand-gold-500">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-ink-900">
                    {titre}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                    {texte}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Équipe */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Reveal>
          <p className="eyebrow text-brand-navy-700 dark:text-brand-gold-300">{a.equipeEyebrow}</p>
          <h2 className="mt-4 max-w-2xl font-display text-3xl font-semibold text-ink-900 sm:text-4xl">
            {a.equipeTitle}
          </h2>
          <p className="mt-4 max-w-2xl text-ink-secondary">{a.equipeDesc}</p>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-5 auto-rows-[190px] sm:grid-cols-4 sm:auto-rows-[215px]">
          {EQUIPE_IMAGES.map((src, i) => (
            <Reveal
              key={src}
              delay={i * 80}
              className={i === 0 ? "col-span-2 row-span-2" : i >= 5 ? "col-span-2" : ""}
            >
              <figure className="group relative h-full overflow-hidden rounded-[1.75rem] bg-surface-50">
                <Parallax
                  speed={i % 2 === 0 ? 0.08 : -0.08}
                  className="absolute -inset-y-[10%] inset-x-0"
                >
                  <Image
                    src={src}
                    alt={`${a.equipeRoles[i]} — ${a.equipeTag}`}
                    fill
                    className="scale-110 object-cover transition-transform duration-500 group-hover:scale-[1.18]"
                    sizes="(max-width: 640px) 50vw, 33vw"
                  />
                </Parallax>
                <div className="absolute inset-0 bg-gradient-to-t from-brand-navy-900/85 via-brand-navy-900/10 to-transparent" />
                <figcaption className="absolute inset-x-0 bottom-0 p-4">
                  <p className="text-sm font-semibold text-white">{a.equipeRoles[i]}</p>
                  <p className="text-xs text-white/70">{a.equipeTag}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-navy-gradient px-8 py-14 text-center text-white grain sm:px-16">
            <div className="halo -left-16 -top-16 h-56 w-56 bg-brand-gold-500/20" aria-hidden />
            <div className="halo -bottom-20 -right-10 h-64 w-64 bg-brand-navy-500/40" aria-hidden />
            <h2 className="font-display text-3xl font-semibold sm:text-4xl">
              {a.ctaTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-white/70">{a.ctaDesc}</p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Button asChild size="lg" variant="gold">
                <Link href="/contact">{a.cta1}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-surface/10 hover:text-white"
              >
                <Link href="/evenements">{a.cta2}</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
