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
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link href="/evenements" className="text-sm text-brand-navy-700 hover:underline">
        ← {t.lists.evenements.title}
      </Link>
      <header className="mt-4">
        <Badge variant="gold">{lang === "en" ? "Event" : "Événement"}</Badge>
        <h1 className="mt-3 text-3xl font-display font-semibold text-brand-navy-900">{content.title}</h1>
      </header>

      {content.coverMedia && (
        <div className="relative mt-6 aspect-[16/9] w-full overflow-hidden rounded-xl bg-surface-50">
          <Image
            src={mediaPublicUrl(content.coverMedia.storageKey)}
            alt={content.coverMedia.altText}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 768px"
            priority
          />
        </div>
      )}

      {ev && (
        <dl className="mt-6 grid gap-3 rounded-xl bg-surface-50 p-5 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-2 text-ink-900">
            <CalendarDays className="h-4 w-4 text-brand-navy-700" aria-hidden />
            <span>
              {formatDateTimeFR(ev.startsAt)}
              {ev.endsAt ? ` → ${formatDateTimeFR(ev.endsAt)}` : ""}
            </span>
          </div>
          {ev.locationName && (
            <div className="flex items-center gap-2 text-ink-900">
              <MapPin className="h-4 w-4 text-brand-navy-700" aria-hidden />
              <span>
                {ev.locationName}
                {ev.locationAddress ? ` — ${ev.locationAddress}` : ""}
              </span>
            </div>
          )}
          {ev.registrationEnabled && (
            <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
              <Badge variant={registrationOpen ? "success" : "outline"}>
                {registrationOpen
                  ? t.lists.detail.inscriptionActive
                  : t.lists.detail.inscriptionFermee}
              </Badge>
              {stats && (
                <span className="text-xs text-ink-secondary">
                  {stats.remaining === null
                    ? t.registration.unlimited
                    : stats.remaining === 0
                      ? t.registration.complete
                      : t.registration.seatsLeft(stats.remaining)}
                  {ev.capacity ? ` / ${ev.capacity}` : ""}
                </span>
              )}
            </div>
          )}
        </dl>
      )}

      {content.summary && (
        <p className="mt-6 text-lg leading-relaxed text-ink-900">{content.summary}</p>
      )}
      {content.body && (
        <div className="mt-4 space-y-4 whitespace-pre-line leading-relaxed text-ink-900">
          {content.body}
        </div>
      )}

      {ev?.registrationEnabled && (
        <div className="mt-8">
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
                name: "Église Mont-Sinaï — C.I.M.P",
              },
            }),
          }}
        />
      )}
    </article>
  );
}
