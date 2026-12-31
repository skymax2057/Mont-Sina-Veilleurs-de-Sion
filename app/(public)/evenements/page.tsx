import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { getPublishedContents } from "@/lib/content";
import { ContentCard } from "@/components/shared/content-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateTimeFR } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.lists.evenements.title, description: t.lists.evenements.desc };
}

export const dynamic = "force-dynamic";

export default async function EvenementsPage() {
  const [{ t }, aVenir, passes] = await Promise.all([
    getI18n(),
    getPublishedContents({ type: "EVENEMENT", upcoming: true, take: 50 }),
    getPublishedContents({ type: "EVENEMENT", upcoming: false, take: 20 }),
  ]);
  const e = t.lists.evenements;

  return (
    <>
      <PageHero
        title={e.title}
        description={e.desc}
        listen
        image="/images/evenement-communaute.jpg"
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: e.title },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{e.aVenir}</h2>
        {aVenir.length === 0 ? (
          <EmptyState
            className="mt-4"
            icon={<CalendarDays className="h-5 w-5" aria-hidden />}
            title={e.aVenir}
            description={e.empty}
          />
        ) : (
          <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {aVenir.map((item, i) => (
              <Reveal key={item.id} delay={(i % 3) * 90}>
                <ContentCard
                  type={item.type}
                  title={item.title}
                  slug={item.slug}
                  summary={item.summary}
                  basePath="/evenements"
                  meta={item.event?.startsAt ? formatDateTimeFR(item.event.startsAt) : undefined}
                  imageUrl={item.coverMedia ? mediaPublicUrl(item.coverMedia.storageKey) : null}
                  imageAlt={item.coverMedia?.altText}
                  extraBadge={
                    item.event?.registrationEnabled ? t.lists.detail.inscriptionActive : undefined
                  }
                />
              </Reveal>
            ))}
          </div>
        )}

        {passes.length > 0 && (
          <>
            <h2 className="mt-14 font-display text-2xl font-semibold text-ink-secondary">{e.passes}</h2>
            <div className="mt-6 grid gap-8 opacity-70 sm:grid-cols-2 lg:grid-cols-3">
              {passes.map((item) => (
                <ContentCard
                  key={item.id}
                  type={item.type}
                  title={item.title}
                  slug={item.slug}
                  summary={item.summary}
                  basePath="/evenements"
                  meta={item.event?.startsAt ? formatDateTimeFR(item.event.startsAt) : undefined}
                  imageUrl={item.coverMedia ? mediaPublicUrl(item.coverMedia.storageKey) : null}
                  imageAlt={item.coverMedia?.altText}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
