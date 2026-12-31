import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MapPin, CalendarDays, FolderOpen } from "lucide-react";
import { getPublishedContentBySlug } from "@/lib/content";
import { getEventRegistrationStats } from "@/lib/event-registrations";
import { RegistrationForm } from "../registration-form";
import { Badge } from "@/components/ui/badge";
import { PageHero } from "@/components/shared/page-hero";
import { ShareButtons } from "@/components/shared/share-buttons";
import { JsonLd } from "@/components/shared/json-ld";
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

  const coverUrl = content.coverMedia ? mediaPublicUrl(content.coverMedia.storageKey) : null;

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");
  const pageUrl = `${siteUrl}/evenements/${slug}`;

  // Lien « Ajouter à Google Agenda » (format dates YYYYMMDDTHHMMSSZ).
  const gcalDate = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const googleCalUrl = ev
    ? `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(content.title)}&dates=${gcalDate(ev.startsAt)}/${gcalDate(ev.endsAt ?? new Date(ev.startsAt.getTime() + 3600_000))}&location=${encodeURIComponent([ev.locationName, ev.locationAddress].filter(Boolean).join(", "))}&details=${encodeURIComponent(pageUrl)}`
    : null;

  return (
    <article>
      {ev && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Event",
            name: content.title,
            description: content.summary ?? undefined,
            startDate: ev.startsAt.toISOString(),
            ...(ev.endsAt ? { endDate: ev.endsAt.toISOString() } : {}),
            eventStatus: "https://schema.org/EventScheduled",
            eventAttendanceMode: ev.locationName
              ? "https://schema.org/OfflineEventAttendanceMode"
              : "https://schema.org/OnlineEventAttendanceMode",
            location: ev.locationName
              ? {
                  "@type": "Place",
                  name: ev.locationName,
                  ...(ev.locationAddress
                    ? {
                        address: {
                          "@type": "PostalAddress",
                          streetAddress: ev.locationAddress,
                          addressLocality: "Libreville",
                          addressCountry: "GA",
                        },
                      }
                    : {}),
                }
              : undefined,
            image: coverUrl ? [coverUrl] : undefined,
            url: pageUrl,
            organizer: {
              "@type": "Church",
              name: "Église Sion — C.I.M.P",
              url: siteUrl,
            },
          }}
        />
      )}
      <PageHero
        title={content.title}
        listen
        listenText={[content.title, content.summary].filter(Boolean).join(". ")}
        image={coverUrl ?? "/images/evenement-communaute.jpg"}
        imageClassName={coverUrl ? "opacity-45" : undefined}
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.lists.evenements.title, href: "/evenements" },
        ]}
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="gold">{lang === "en" ? "Event" : "Événement"}</Badge>
            {content.category && (
              <Badge variant="outline" className="border-white/25 bg-white/5 text-white/80">
                <FolderOpen className="mr-1 size-3" aria-hidden />
                {content.category}
              </Badge>
            )}
          </div>
          {ev && (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-white/85">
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
            <div className="flex flex-wrap items-center gap-3">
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
                  className="ml-auto inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-2.5 text-sm font-semibold text-brand-navy-900 shadow-lg shadow-brand-gold-500/30 transition-all hover:-translate-y-0.5"
                >
                  {t.registration.title}
                </a>
              )}
            </div>
          )}
          {googleCalUrl && (
            <a
              href={googleCalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-4 py-2 text-xs font-semibold text-white/80 backdrop-blur-sm transition-all hover:border-brand-gold-400/60 hover:text-brand-gold-300"
            >
              <CalendarDays className="size-3.5" aria-hidden />
              {lang === "en" ? "Add to Google Calendar" : "Ajouter à Google Agenda"}
            </a>
          )}
        </div>
      </PageHero>

      <div className="relative z-10 mx-auto -mt-10 max-w-3xl px-4 pb-8 sm:px-6">
        <div className="rounded-[1.75rem] border border-border bg-surface p-6 shadow-premium sm:p-10">
          {content.summary && (
            <p className="text-lg font-medium leading-relaxed text-ink-900">{content.summary}</p>
          )}
          {content.body && (
            <div className="mt-6 space-y-4 whitespace-pre-line border-t border-border pt-6 leading-relaxed text-ink-secondary">
              {content.body}
            </div>
          )}
        </div>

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
        <div className="mt-6">
          <ShareButtons
            url={pageUrl}
            title={content.title}
            text={content.summary ?? undefined}
            labels={{
              share: lang === "en" ? "Share" : "Partager",
              copy: lang === "en" ? "Copy link" : "Copier le lien",
              copied: lang === "en" ? "Copied!" : "Copié !",
              whatsapp: "WhatsApp",
            }}
          />
        </div>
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
