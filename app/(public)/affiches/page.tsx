import type { Metadata } from "next";
import { FileImage } from "lucide-react";
import { getPublishedContents } from "@/lib/content";
import { ContentCard } from "@/components/shared/content-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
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
    <>
      <PageHero
        title={t.lists.affiches.title}
        description={t.lists.affiches.desc}
        listen
        image="/images/hero-accueil.jpg"
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.lists.affiches.title },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        {affiches.length === 0 ? (
          <EmptyState
            icon={<FileImage className="h-5 w-5" aria-hidden />}
            title={t.lists.affiches.title}
            description={t.lists.affiches.empty}
          />
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {affiches.map((a, i) => (
              <Reveal key={a.id} delay={(i % 3) * 90}>
                <ContentCard
                  type={a.type}
                  title={a.title}
                  slug={a.slug}
                  summary={a.summary}
                  basePath="/affiches"
                  imageUrl={a.coverMedia ? mediaPublicUrl(a.coverMedia.storageKey) : null}
                  imageAlt={a.coverMedia?.altText}
                />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
