import Image from "next/image";
import type { Metadata } from "next";
import { getPublishedContents } from "@/lib/content";
import { ContentCard } from "@/components/shared/content-card";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateFR } from "@/lib/utils";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.lists.annonces.title, description: t.lists.annonces.desc };
}

export const dynamic = "force-dynamic";

export default async function AnnoncesPage() {
  const [{ t }, annonces] = await Promise.all([
    getI18n(),
    getPublishedContents({ type: "ANNONCE", take: 50 }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="relative mb-8 h-48 overflow-hidden rounded-2xl sm:h-56">
        <Image
          src="/images/annonce-lumiere.jpg"
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 1152px) 100vw, 1152px"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-navy-900/80 to-brand-navy-900/30" />
        <div className="absolute inset-0 flex items-center px-6">
          <h1 className="font-display text-3xl font-semibold text-white">{t.lists.annonces.title}</h1>
        </div>
      </div>
      <p className="mt-2 max-w-2xl text-ink-secondary">{t.lists.annonces.desc}</p>

      {annonces.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Image
            src="/images/empty-state-dove.png"
            alt=""
            width={120}
            height={120}
            className="opacity-80"
          />
          <p className="mt-4 text-ink-secondary">{t.lists.annonces.empty}</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {annonces.map((a) => (
            <ContentCard
              key={a.id}
              type={a.type}
              title={a.title}
              slug={a.slug}
              summary={a.summary}
              basePath="/annonces"
              meta={a.publishedAt ? formatDateFR(a.publishedAt) : undefined}
              imageUrl={a.coverMedia ? mediaPublicUrl(a.coverMedia.storageKey) : null}
              imageAlt={a.coverMedia?.altText}
            />
          ))}
        </div>
      )}
    </div>
  );
}
