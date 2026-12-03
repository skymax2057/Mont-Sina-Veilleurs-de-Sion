import Image from "next/image";
import type { Metadata } from "next";
import { CalendarDays } from "lucide-react";
import { getPublishedContents } from "@/lib/content";
import { ContentCard } from "@/components/shared/content-card";
import { EmptyState } from "@/components/shared/empty-state";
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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="relative mb-8 h-48 overflow-hidden rounded-2xl sm:h-56">
        <Image
          src="/images/evenement-communaute.jpg"
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 1152px) 100vw, 1152px"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-navy-900/80 to-brand-navy-900/30" />
        <div className="absolute inset-0 flex items-center px-6">
          <h1 className="font-display text-3xl font-semibold text-white">{e.title}</h1>
        </div>
      </div>
      <p className="mt-2 max-w-2xl text-ink-secondary">{e.desc}</p>

      <h2 className="mt-10 font-display text-xl font-semibold text-brand-navy-900">{e.aVenir}</h2>
      {aVenir.length === 0 ? (
        <EmptyState
          className="mt-4"
          icon={<CalendarDays className="h-5 w-5" aria-hidden />}
          title={e.aVenir}
          description={e.empty}
        />
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {aVenir.map((item) => (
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
      )}

      {passes.length > 0 && (
        <>
          <h2 className="mt-12 font-display text-xl font-semibold text-ink-secondary">{e.passes}</h2>
          <div className="mt-4 grid gap-4 opacity-70 sm:grid-cols-2 lg:grid-cols-3">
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
  );
}
