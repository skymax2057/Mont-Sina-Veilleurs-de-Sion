import Image from "next/image";
import { getPublishedContents } from "@/lib/content";
import { ContentCard } from "@/components/shared/content-card";
import { formatDateTimeFR } from "@/lib/utils";

export const metadata = { title: "Événements" };
export const dynamic = "force-dynamic";

export default async function EvenementsPage() {
  const [aVenir, passes] = await Promise.all([
    getPublishedContents({ type: "EVENEMENT", upcoming: true, take: 50 }),
    getPublishedContents({ type: "EVENEMENT", upcoming: false, take: 20 }),
  ]);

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
          <h1 className="text-3xl font-bold text-white">Événements</h1>
        </div>
      </div>
      <p className="mt-2 max-w-2xl text-ink-secondary">
        Cultes, réunions, temps de prière et rendez-vous de la communauté.
      </p>

      <h2 className="mt-10 text-xl font-semibold text-brand-navy-900">À venir</h2>
      {aVenir.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-ink-secondary">
          Aucun événement à venir pour le moment.
        </p>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {aVenir.map((e) => (
            <ContentCard
              key={e.id}
              type={e.type}
              title={e.title}
              slug={e.slug}
              summary={e.summary}
              basePath="/evenements"
              meta={e.event?.startsAt ? formatDateTimeFR(e.event.startsAt) : undefined}
              imageUrl={e.coverMedia ? `/${e.coverMedia.storageKey}` : null}
              imageAlt={e.coverMedia?.altText}
            />
          ))}
        </div>
      )}

      {passes.length > 0 && (
        <>
          <h2 className="mt-12 text-xl font-semibold text-ink-secondary">Passés</h2>
          <div className="mt-4 grid gap-4 opacity-70 sm:grid-cols-2 lg:grid-cols-3">
            {passes.map((e) => (
              <ContentCard
                key={e.id}
                type={e.type}
                title={e.title}
                slug={e.slug}
                summary={e.summary}
                basePath="/evenements"
                meta={e.event?.startsAt ? formatDateTimeFR(e.event.startsAt) : undefined}
                imageUrl={e.coverMedia ? `/${e.coverMedia.storageKey}` : null}
                imageAlt={e.coverMedia?.altText}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
