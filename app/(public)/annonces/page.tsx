import type { Metadata } from "next";
import { Megaphone } from "lucide-react";
import { getPublishedContents } from "@/lib/content";
import { ContentCard } from "@/components/shared/content-card";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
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
    <>
      <PageHero
        title={t.lists.annonces.title}
        description={t.lists.annonces.desc}
        listen
        image="/images/annonce-lumiere.jpg"
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.lists.annonces.title },
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        {annonces.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="h-5 w-5" aria-hidden />}
            title={t.lists.annonces.title}
            description={t.lists.annonces.empty}
          />
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {annonces.map((a, i) => (
              <Reveal key={a.id} delay={(i % 3) * 90}>
                <ContentCard
                  type={a.type}
                  title={a.title}
                  slug={a.slug}
                  summary={a.summary}
                  basePath="/annonces"
                  meta={a.publishedAt ? formatDateFR(a.publishedAt) : undefined}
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
