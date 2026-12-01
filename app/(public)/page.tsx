import Link from "next/link";
import Image from "next/image";
import { getPublishedContents, type PublicContent } from "@/lib/content";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ContentCard } from "@/components/shared/content-card";
import { Reveal } from "@/components/shared/reveal";
import { ContactForm } from "./contact-form";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateTimeFR } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PROMISE = ["Accueillir.", "Informer.", "Relier.", "Accompagner."];
const PROMISE_EN = ["Welcome.", "Inform.", "Connect.", "Accompany."];

const COMMUNAUTE_IMAGES = Array.from(
  { length: 7 },
  (_, i) => `/images/equipe-0${i + 1}.jpg`
);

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
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-gradient text-white grain">
        <Image
          src="/images/hero-accueil.jpg"
          alt=""
          fill
          priority
          className="animate-ken-burns object-cover opacity-30"
          sizes="100vw"
        />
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
                className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/evenements">{t.home.ctaEvents}</Link>
              </Button>
            </div>
          </Reveal>
        </div>

        {/* Chiffres */}
        <div className="relative border-t border-white/10 bg-brand-navy-900/40 backdrop-blur-sm">
          <div className="mx-auto grid max-w-7xl grid-cols-3 divide-x divide-white/10 px-4 sm:px-6 lg:px-8">
            {t.home.stats.map((c) => (
              <div key={c.label} className="px-4 py-6 text-center sm:px-8">
                <p className="font-display text-2xl font-semibold text-brand-gold-300 sm:text-3xl">
                  {c.value}
                </p>
                <p className="mt-1 text-xs uppercase tracking-wider text-white/60 sm:text-sm">
                  {c.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mission */}
      <section id="mission" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <Reveal>
            <p className="eyebrow text-brand-navy-700">
              {t.home.missionEyebrow}
            </p>
            <h2 className="mt-4 font-display text-3xl font-semibold text-brand-navy-900 sm:text-4xl">
              {t.home.missionTitle}
            </h2>
            <p className="mt-5 leading-relaxed text-ink-900">{t.home.missionP1}</p>
            <p className="mt-4 leading-relaxed text-ink-secondary">{t.home.missionP2}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild variant="outline">
                <Link href="/a-propos">{t.home.ctaApropos}</Link>
              </Button>
              <Button asChild variant="ghost" className="text-brand-navy-700">
                <Link href="/galerie">{t.home.ctaGalerie} →</Link>
              </Button>
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2">
            {t.home.cards.map(([title, text], i) => (
              <Reveal key={title} delay={i * 90} className={i % 2 === 1 ? "sm:mt-8" : ""}>
                <Card className="card-premium h-full border-0 bg-white shadow-sm">
                  <CardHeader className="pb-2">
                    <CardTitle className="font-display text-base text-brand-navy-900">
                      {title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm leading-relaxed text-ink-secondary">
                    {text}
                  </CardContent>
                </Card>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Événements */}
      <section id="evenements" className="relative overflow-hidden bg-navy-gradient py-20 text-white grain">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow text-brand-gold-300">{t.home.eventsEyebrow}</p>
              <h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">
                {t.home.eventsTitle}
              </h2>
            </div>
            <Button asChild variant="outline" className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white">
              <Link href="/evenements">{t.home.eventsAll}</Link>
            </Button>
          </Reveal>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {events.length === 0 ? (
              <Card className="border-dashed bg-white/5 md:col-span-3 text-white backdrop-blur-sm">
                <CardContent className="py-10 text-center text-white/70">
                  {t.home.eventsEmpty}
                </CardContent>
              </Card>
            ) : (
              events.map((item, i) => (
                <Reveal key={item.id} delay={i * 110}>
                  <Link href={`/evenements/${item.slug}`} className="group block h-full">
                    <Card className="card-premium h-full overflow-hidden border-0 bg-white text-ink-900">
                      {item.coverMedia && (
                        <div className="relative aspect-[16/9] w-full overflow-hidden bg-surface-50">
                          <Image
                            src={mediaPublicUrl(item.coverMedia.storageKey)}
                            alt={item.coverMedia.altText}
                            fill
                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                            sizes="(max-width: 768px) 100vw, 33vw"
                          />
                        </div>
                      )}
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="gold">{t.home.badgeEvent}</Badge>
                          <span className="text-xs text-ink-secondary">
                            {item.event?.startsAt ? formatDateTimeFR(item.event.startsAt) : "—"}
                          </span>
                        </div>
                        <CardTitle className="mt-2 font-display text-lg group-hover:text-brand-navy-700">
                          {item.title}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-2 text-sm text-ink-secondary">
                        {item.event?.locationName && <p>📍 {item.event.locationName}</p>}
                        {item.summary && <p>{item.summary}</p>}
                      </CardContent>
                    </Card>
                  </Link>
                </Reveal>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Communauté en images */}
      <section className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6 lg:px-8">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="eyebrow justify-center text-brand-navy-700">{t.home.communauteEyebrow}</p>
          <h2 className="mt-4 font-display text-3xl font-semibold text-brand-navy-900 sm:text-4xl">
            {t.home.communauteTitle}
          </h2>
          <p className="mt-4 text-ink-secondary">{t.home.communauteDesc}</p>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {COMMUNAUTE_IMAGES.map((src, i) => (
            <Reveal key={src} delay={(i % 4) * 80}>
              <div className="group relative aspect-square overflow-hidden rounded-2xl bg-surface-50">
                <Image
                  src={src}
                  alt={t.home.altPortrait(i + 1)}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                  sizes="(max-width: 768px) 50vw, 25vw"
                />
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
            <p className="eyebrow text-brand-navy-700">{t.home.annoncesEyebrow}</p>
            <h2 className="mt-3 font-display text-3xl font-semibold text-brand-navy-900 sm:text-4xl">
              {t.home.annoncesTitle}
            </h2>
            <p className="mt-3 max-w-2xl text-ink-secondary">{t.home.annoncesDesc}</p>
          </div>
          <Button asChild variant="outline">
            <Link href="/annonces">{t.home.annoncesAll}</Link>
          </Button>
        </Reveal>
        {annonces.length === 0 ? (
          <p className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-ink-secondary">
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

      {/* FAQ teaser */}
      <section className="bg-surface-50 py-16">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="font-display text-2xl font-semibold text-brand-navy-900">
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
      <section id="contact" className="scroll-mt-24 bg-navy-gradient py-20 text-white grain">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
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
