import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, CalendarDays } from "lucide-react";
import { getPublishedContentBySlug } from "@/lib/content";
import { getEventRegistrationStats } from "@/lib/event-registrations";
import { RegistrationForm } from "../registration-form";
import { Badge } from "@/components/ui/badge";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateFR, formatDateTimeFR } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const content = await getPublishedContentBySlug(slug);
  if (!content || content.type !== "EVENEMENT") return { title: "Événement introuvable" };
  return {
    title: content.title,
    description: content.summary ?? undefined,
  };
}

export default async function EvenementDetailPage({ params }: Props) {
  const { slug } = await params;
  const [{ lang, t }, content] = await Promise.all([
    getI18n(),
    getPublishedContentBySlug(slug),
  ]);
  if (!content || content.type !== "EVENEMENT") notFound();
  const ev = content.event;

  const stats = ev?.registrationEnabled ? await getEventRegistrationStats(ev.id) : null;
  const registrationOpen = Boolean(
    ev?.registrationEnabled &&
      ev.status === "PLANIFIE" &&
      ev.startsAt > new Date() &&
      stats && stats.remaining !== 0
  );
  const { seatsLeft, ...regLabels } = t.registration;
  void seatsLeft; // fonction non sérialisable — utilisée côté serveur uniquement

  return (
    <article>
      <section className="relative overflow-hidden bg-navy-gradient grain">
        {content.coverMedia && (
          <Image
            src={mediaPublicUrl(content.coverMedia.storageKey)}
            alt={content.coverMedia.altText}
            fill
            className="object-cover opacity-45"
            sizes="100vw"
            priority
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-brand-navy-900/40 via-brand-navy-900/30 to-brand-navy-900/90" />
        <div className="relative mx-auto max-w-3xl px-4 pb-16 pt-28 text-white sm:px-6">
          <Link href="/evenements" className="text-sm text-white/70 transition-colors hover:text-brand-gold-300">
            ← {t.lists.evenements.title}
          </Link>
          <div className="mt-5">
            <Badge variant="gold">{lang === "en" ? "Event" : "Événement"}</Badge>
          </div>
          <h1 className="mt-4 font-display text-3xl font-semibold leading-tight sm:text-5xl">
            {content.title}
          </h1>
          {ev && (
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/85">
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-brand-gold-300" aria-hidden />
                {formatDateTimeFR(ev.startsAt)}
                {ev.endsAt ? ` → ${formatDateTimeFR(ev.endsAt)}` : ""}
              </span>
              {ev.locationName && (
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-brand-gold-300" aria-hidden />
                  {ev.locationName}
                  {ev.locationAddress ? ` — ${ev.locationAddress}` : ""}
                </span>
              )}
            </div>
          )}
          {ev?.registrationEnabled && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Badge variant={registrationOpen ? "success" : "outline"}>
                {registrationOpen
                  ? t.lists.detail.inscriptionActive
                  : t.lists.detail.inscriptionFermee}
              </Badge>
              {stats && (
                <span className="text-xs text-white/70">
                  {stats.remaining === null
                    ? t.registration.unlimited
                    : stats.remaining === 0
                      ? t.registration.complete
                      : t.registration.seatsLeft(stats.remaining)}
                  {ev.capacity ? ` / ${ev.capacity}` : ""}
                </span>
              )}
              {registrationOpen && (
                <a
                  href="#inscription"
                  className="ml-auto inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-2.5 text-sm font-semibold text-brand-navy-900 shadow-lg shadow-brand-gold-500/30 transition-transform hover:-translate-y-0.5"
                >
                  {t.registration.title}
                </a>
              )}
            </div>
          )}
        </div>
      </section>

      <div className="relative z-10 mx-auto -mt-8 max-w-3xl px-4 pb-16 sm:px-6">
        {content.summary && (
          <p className="rounded-2xl bg-surface p-6 text-lg font-medium leading-relaxed text-ink-900 shadow-sm">
            {content.summary}
          </p>
        )}
        {content.body && (
          <div className="mt-6 space-y-4 whitespace-pre-line rounded-2xl bg-surface p-6 leading-relaxed text-ink-900 shadow-sm">
            {content.body}
          </div>
        )}

        {ev?.registrationEnabled && (
          <div id="inscription" className="mt-8 scroll-mt-24">
            {registrationOpen ? (
              <RegistrationForm slug={content.slug} labels={regLabels} />
            ) : (
              <p className="rounded-xl bg-surface-50 p-5 text-center text-sm text-ink-secondary">
                {t.registration.closed}
              </p>
            )}
          </div>
        )}

        {content.publishedAt && (
          <p className="mt-8 text-xs text-ink-secondary">
            {t.lists.detail.publieLe} {formatDateFR(content.publishedAt)}
          </p>
        )}
      </div>

      {ev && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Event",
              name: content.title,
              description: content.summary ?? undefined,
              startDate: ev.startsAt.toISOString(),
              endDate: ev.endsAt?.toISOString(),
              eventStatus: "https://schema.org/EventScheduled",
              location: ev.locationName
                ? {
                    "@type": "Place",
                    name: ev.locationName,
                    address: ev.locationAddress ?? undefined,
                  }
                : undefined,
              organizer: {
                "@type": "Organization",
                name: "Église Sion — C.I.M.P",
              },
            }),
          }}
        />
      )}
    </article>
  );
}
