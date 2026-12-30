import Link from "next/link";
import Image from "next/image";
import { CalendarDays } from "lucide-react";
import { getPublishedContents, type PublicContent } from "@/lib/content";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ContentCard } from "@/components/shared/content-card";
import { Reveal } from "@/components/shared/reveal";
import { Marquee } from "@/components/shared/marquee";
import { AnimatedNumber } from "@/components/shared/animated-number";
import { ListenButton } from "@/components/shared/listen-button";
import { ServiceCountdown } from "@/components/shared/service-countdown";
import { HeroBackdrop } from "@/components/shared/hero-backdrop";
import { Parallax } from "@/components/shared/parallax";
import { Tilt } from "@/components/shared/tilt";
import { Ornament } from "@/components/shared/ornament";
import { ContactForm } from "./contact-form";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateTimeFR, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PROMISE = ["Accueillir.", "Informer.", "Relier.", "Accompagner."];
const PROMISE_EN = ["Welcome.", "Inform.", "Connect.", "Accompany."];

const COMMUNAUTE_IMAGES = Array.from(
  { length: 7 },
  (_, i) => `/images/equipe-0${i + 1}.jpg`
);

// Teintes pastel en rotation pour les cartes « promesse » (bento doux).
const CARD_TINTS = [
  "tint-gold",
  "tint-sky",
  "tint-olive",
  "tint-violet",
];

async function getUpcomingEvents(): Promise<PublicContent[]> {
  try {
    return await getPublishedContents({
      type: "EVENEMENT",
      upcoming: true,
      take: 3,
    });
  } catch {
    return [];
  }
}

async function getLatestAnnouncements() {
  try {
    return await getPublishedContents({ type: "ANNONCE", take: 3 });
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [{ lang, t }, events, annonces] = await Promise.all([
    getI18n(),
    getUpcomingEvents(),
    getLatestAnnouncements(),
  ]);

  const promise = lang === "en" ? PROMISE_EN : PROMISE;

  return (
    <>
      {/* Hero — remonte sous la pilule de header (plus de bande vide) */}
      <section className="relative -mt-[4.25rem] overflow-hidden bg-navy-gradient text-white grain">
        <HeroBackdrop />
        {/* Halos colorés en parallaxe (profondeur au scroll) */}
        <Parallax speed={0.18} className="absolute left-[-10%] top-[-20%] h-96 w-96">
          <div className="halo h-full w-full bg-brand-gold-500/25" aria-hidden />
        </Parallax>
        <Parallax speed={-0.12} className="absolute right-[-8%] top-[10%] h-80 w-80">
          <div className="halo h-full w-full bg-brand-navy-500/40" aria-hidden />
        </Parallax>
        <Parallax speed={0.08} className="absolute bottom-[-30%] left-[30%] h-72 w-72">
          <div className="halo h-full w-full bg-brand-gold-400/15" aria-hidden />
        </Parallax>
        <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/50 via-brand-navy-900/60 to-brand-navy-900" />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32 lg:px-8">
          <Reveal>
            <p className="eyebrow text-brand-gold-300">
              {t.home.eyebrow}
            </p>
            <h1 className="mt-6 max-w-4xl font-display text-5xl font-semibold leading-[1.08] sm:text-6xl lg:text-7xl">
              {promise.map((word, i) => (
                <span
                  key={word}
                  className={`mr-4 inline-block sm:mr-6 ${i % 2 === 0 ? "text-white" : "text-gold-gradient"}`}
                >
                  {word}
                </span>
              ))}
            </h1>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-white/75">
              {t.home.hero}
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Button asChild size="lg" variant="gold">
                <Link href="/contact">{t.home.ctaContact}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/30 bg-transparent text-white hover:bg-surface/10 hover:text-white"
              >
                <Link href="/evenements">{t.home.ctaEvents}</Link>
              </Button>
            </div>
            <div className="mt-6">
              <ListenButton
                text={`${t.home.eyebrow}. ${t.home.hero}`}
                locale={lang === "en" ? "en-US" : "fr-FR"}
                label={t.a11y.listen}
                stopLabel={t.a11y.stop}
              />
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              {t.contact.infos.slice(0, 2).map((info) => (
                <span
                  key={info.titre}
                  className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs backdrop-blur-sm"
                >
                  <CalendarDays className="size-3.5 shrink-0 text-brand-gold-400" aria-hidden />
                  <span className="font-semibold text-white/90">{info.titre}</span>
                  <span className="text-white/75">{info.lignes[0]}</span>
                </span>
              ))}
            </div>
          </Reveal>
        </div>

        {/* Chiffres — widget sombre en verre */}
        <div className="relative border-t border-white/10 bg-brand-navy-900/40 py-8 backdrop-blur-sm">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
            {t.home.stats.map((c) => (
              <div
                key={c.label}
                className="glass-dark rounded-3xl px-6 py-5 text-center"
              >
                <p className="font-display text-3xl font-semibold text-brand-gold-300 sm:text-4xl">
                  <AnimatedNumber value={c.value} />
                </p>
                <p className="mt-1.5 text-xs font-medium uppercase tracking-[0.14em] text-white/70 sm:text-sm">
                  {c.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Compte à rebours du prochain culte */}
      <div className="border-b border-white/10 bg-brand-navy-900/70">
        <div className="mx-auto flex max-w-7xl justify-center px-4 py-3 sm:px-6 lg:px-8">
          <ServiceCountdown label={t.home.nextService} locale={lang === "en" ? "en" : "fr"} />
        </div>
      </div>

      {/* Marquee */}
      <Marquee
        items={promise}
        tone="light"
        className="border-y border-white/10 bg-brand-navy-900/80"
      />

      {/* Mission */}
      <section id="mission" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <p className="eyebrow text-brand-navy-700 dark:text-brand-gold-300">
              {t.home.missionEyebrow}
            </p>
            <h2 className="mt-4 font-display text-3xl font-semibold text-ink-900 sm:text-4xl">
              {t.home.missionTitle}
            </h2>
            <p className="mt-5 leading-relaxed text-ink-900">{t.home.missionP1}</p>
            <p className="mt-4 leading-relaxed text-ink-secondary">{t.home.missionP2}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/a-propos">{t.home.ctaApropos}</Link>
              </Button>
              <Button asChild variant="ghost" className="text-brand-navy-700 dark:text-brand-gold-300">
                <Link href="/galerie">{t.home.ctaGalerie} →</Link>
              </Button>
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            <Reveal className="sm:col-span-2">
              <div className="relative aspect-[16/7] overflow-hidden rounded-[1.75rem] shadow-premium">
                <Parallax speed={0.1} className="absolute -inset-y-[12%] inset-x-0">
                  <Image
                    src="/images/evenement-communaute.jpg"
                    alt={t.apropos.imgAlt}
                    fill
                    className="scale-110 object-cover"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                </Parallax>
              </div>
            </Reveal>
            {t.home.cards.map(([title, text], i) => (
              <Reveal key={title} delay={i * 90} className={i % 2 === 1 ? "sm:mt-8" : ""}>
                <Tilt className="h-full" max={4}>
                <Card
                  className={cn(
                    "card-premium h-full border-0",
                    CARD_TINTS[i % CARD_TINTS.length]
                  )}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="font-display text-base text-ink-900">
                      {title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm leading-relaxed text-ink-secondary">
                    {text}
                  </CardContent>
                </Card>
                </Tilt>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <Ornament className="-my-8 py-6" />

      {/* Événements */}
      <section id="evenements" className="relative overflow-hidden bg-navy-gradient py-20 text-white grain">
        {/* Halos de profondeur */}
        <Parallax speed={0.15} className="absolute -left-24 top-10 h-80 w-80">
          <div className="halo h-full w-full bg-brand-gold-500/15" aria-hidden />
        </Parallax>
        <Parallax speed={-0.1} className="absolute -right-20 bottom-0 h-96 w-96">
          <div className="halo h-full w-full bg-brand-navy-500/40" aria-hidden />
        </Parallax>
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-brand-gold-300">{t.home.eventsEyebrow}</p>
              <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
                {t.home.eventsTitle}
              </h2>
            </div>
            <Button asChild variant="outline" className="border-white/25 bg-transparent text-white hover:bg-surface/10 hover:text-white">
              <Link href="/evenements">{t.home.eventsAll}</Link>
            </Button>
          </Reveal>
          {events.length === 0 ? (
            <Card className="mt-10 border-dashed bg-surface/5 text-white backdrop-blur-sm">
              <CardContent className="py-10 text-center text-white/70">
                {t.home.eventsEmpty}
              </CardContent>
            </Card>
          ) : (
            <>
              <Reveal className="mt-10">
                <ContentCard
                  featured
                  type={events[0].type}
                  title={events[0].title}
                  slug={events[0].slug}
                  summary={events[0].summary}
                  basePath="/evenements"
                  meta={events[0].event?.startsAt ? formatDateTimeFR(events[0].event.startsAt) : undefined}
                  imageUrl={events[0].coverMedia ? mediaPublicUrl(events[0].coverMedia.storageKey) : null}
                  imageAlt={events[0].coverMedia?.altText}
                  extraBadge={
                    events[0].event?.registrationEnabled
                      ? t.lists.detail.inscriptionActive
                      : undefined
                  }
                />
              </Reveal>
              {events.length > 1 && (
                <div className="mt-6 grid gap-6 md:grid-cols-2">
                  {events.slice(1).map((item, i) => (
                    <Reveal key={item.id} delay={i * 110} className={events.length === 2 ? "md:col-span-2" : ""}>
                      <ContentCard
                        type={item.type}
                        title={item.title}
                        slug={item.slug}
                        summary={item.summary}
                        basePath="/evenements"
                        meta={item.event?.startsAt ? formatDateTimeFR(item.event.startsAt) : undefined}
                        imageUrl={item.coverMedia ? mediaPublicUrl(item.coverMedia.storageKey) : null}
                        imageAlt={item.coverMedia?.altText}
                      />
                    </Reveal>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* Communauté en images */}
      <section className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow justify-center text-brand-navy-700 dark:text-brand-gold-300">{t.home.communauteEyebrow}</p>
          <h2 className="mt-4 font-display text-3xl font-semibold text-ink-900 sm:text-4xl">
            {t.home.communauteTitle}
          </h2>
          <p className="mt-4 text-ink-secondary">{t.home.communauteDesc}</p>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-4 auto-rows-[190px] sm:grid-cols-4 sm:auto-rows-[210px]">
          {COMMUNAUTE_IMAGES.map((src, i) => (
            <Reveal
              key={src}
              delay={(i % 4) * 80}
              className={i === 0 ? "col-span-2 row-span-2" : i >= 5 ? "col-span-2" : ""}
            >
              <div className="group relative h-full overflow-hidden rounded-[1.75rem] bg-surface-50">
                <Parallax
                  speed={i % 2 === 0 ? 0.08 : -0.08}
                  className="absolute -inset-y-[10%] inset-x-0"
                >
                  <Image
                    src={src}
                    alt={t.home.altPortrait(i + 1)}
                    fill
                    className="scale-110 object-cover transition-transform duration-500 group-hover:scale-[1.18]"
                    sizes="(max-width: 640px) 50vw, 33vw"
                  />
                </Parallax>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8 text-center">
          <Button asChild variant="outline">
            <Link href="/galerie">{t.home.galerieCta}</Link>
          </Button>
        </Reveal>
      </section>

      {/* Annonces */}
      <section id="annonces" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow text-brand-navy-700 dark:text-brand-gold-300">{t.home.annoncesEyebrow}</p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-ink-900 sm:text-4xl">
              {t.home.annoncesTitle}
            </h2>
            <p className="mt-3 max-w-2xl text-ink-secondary">{t.home.annoncesDesc}</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/annonces">{t.home.annoncesAll}</Link>
          </Button>
        </Reveal>
        {annonces.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-dashed border-border bg-surface px-6 py-10 text-center text-ink-secondary">
            {t.home.annoncesEmpty}
          </p>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {annonces.map((a, i) => (
              <Reveal key={a.id} delay={i * 100}>
                <ContentCard
                  type={a.type}
                  title={a.title}
                  slug={a.slug}
                  summary={a.summary}
                  basePath="/annonces"
                  imageUrl={a.coverMedia ? mediaPublicUrl(a.coverMedia.storageKey) : null}
                  imageAlt={a.coverMedia?.altText}
                />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <Ornament className="-my-8 py-6" />

      {/* FAQ teaser */}
      <section className="bg-surface-50 py-16">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-ink-900">
              {t.home.faqTitle}
            </h2>
            <p className="mt-2 max-w-xl text-ink-secondary">{t.home.faqDesc}</p>
          </Reveal>
          <Reveal delay={100}>
            <Button asChild variant="gold">
              <Link href="/faq">{t.home.faqCta}</Link>
            </Button>
          </Reveal>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="relative scroll-mt-24 overflow-hidden bg-navy-gradient py-20 text-white grain">
        <Parallax speed={0.14} className="absolute -left-20 bottom-0 h-80 w-80">
          <div className="halo h-full w-full bg-brand-gold-500/15" aria-hidden />
        </Parallax>
        <Parallax speed={-0.12} className="absolute -right-16 top-0 h-72 w-72">
          <div className="halo h-full w-full bg-brand-navy-500/40" aria-hidden />
        </Parallax>
        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <Reveal>
            <p className="eyebrow text-brand-gold-300">{t.home.contactEyebrow}</p>
            <h2 className="mt-4 font-display text-3xl font-semibold sm:text-4xl">
              {t.home.contactTitle}
            </h2>
            <p className="mt-5 leading-relaxed text-white/75">{t.home.contactDesc}</p>
            <ul className="mt-7 space-y-3 text-sm text-white/70">
              {t.home.contactPoints.map((point) => (
                <li key={point} className="flex items-center gap-2">✓ {point}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <ContactForm labels={t.contactForm} />
          </Reveal>
        </div>
      </section>
    </>
  );
}
