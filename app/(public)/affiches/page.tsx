import type { Metadata } from "next";
import { FileImage } from "lucide-react";
import { getPublishedContents } from "@/lib/content";
import { ContentCard } from "@/components/shared/content-card";
import { EmptyState } from "@/components/shared/empty-state";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: t.lists.affiches.title, description: t.lists.affiches.desc };
}

export const dynamic = "force-dynamic";

export default async function AffichesPage() {
  const [{ t }, affiches] = await Promise.all([
    getI18n(),
    getPublishedContents({ type: "POSTER", take: 50 }),
  ]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <h1 className="font-display text-3xl font-semibold text-brand-navy-900">{t.lists.affiches.title}</h1>
      <p className="mt-2 max-w-2xl text-ink-secondary">{t.lists.affiches.desc}</p>

      {affiches.length === 0 ? (
        <EmptyState
          className="mt-10"
          icon={<FileImage className="h-5 w-5" aria-hidden />}
          title={t.lists.affiches.title}
          description={t.lists.affiches.empty}
        />
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {affiches.map((a) => (
            <ContentCard
              key={a.id}
              type={a.type}
              title={a.title}
              slug={a.slug}
              summary={a.summary}
              basePath="/affiches"
              imageUrl={a.coverMedia ? mediaPublicUrl(a.coverMedia.storageKey) : null}
              imageAlt={a.coverMedia?.altText}
            />
          ))}
        </div>
      )}
    </div>
  );
}
