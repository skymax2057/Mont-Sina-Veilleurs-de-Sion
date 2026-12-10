import { notFound } from "next/navigation";
import Image from "next/image";
import type { Metadata } from "next";
import { CalendarDays, FolderOpen } from "lucide-react";
import { getPublishedContentBySlug, getPublishedContents } from "@/lib/content";
import { Badge } from "@/components/ui/badge";
import { ContentCard } from "@/components/shared/content-card";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateFR } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const content = await getPublishedContentBySlug(slug);
  if (!content || content.type !== "POSTER") return { title: "Affiche introuvable" };
  return { title: content.title, description: content.summary ?? undefined };
}

export default async function AfficheDetailPage({ params }: Props) {
  const { slug } = await params;
  const [{ lang, t }, content] = await Promise.all([
    getI18n(),
    getPublishedContentBySlug(slug),
  ]);
  if (!content || content.type !== "POSTER") notFound();

  const related = (await getPublishedContents({ type: "POSTER", take: 4 }))
    .filter((c) => c.slug !== slug)
    .slice(0, 3);

  const coverUrl = content.coverMedia ? mediaPublicUrl(content.coverMedia.storageKey) : null;

  return (
    <article>
      <PageHero
        title={content.title}
        image="/images/hero-accueil.jpg"
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.lists.affiches.title, href: "/affiches" },
        ]}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="gold">{lang === "en" ? "Poster" : "Affiche"}</Badge>
          {content.category && (
            <Badge variant="outline" className="border-white/25 bg-white/5 text-white/80">
              <FolderOpen className="mr-1 size-3" aria-hidden />
              {content.category}
            </Badge>
          )}
          {content.publishedAt && (
            <span className="inline-flex items-center gap-1.5 text-xs text-white/70">
              <CalendarDays className="size-3.5" aria-hidden />
              {t.lists.detail.publieLe} {formatDateFR(content.publishedAt)}
            </span>
          )}
        </div>
      </PageHero>

      <div className="relative z-10 mx-auto -mt-10 max-w-3xl px-4 pb-8 sm:px-6">
        <div className="overflow-hidden rounded-2xl bg-surface shadow-premium">
          {coverUrl && (
            <div className="relative aspect-[4/3] w-full bg-surface-50 sm:aspect-[16/9]">
              <Image
                src={coverUrl}
                alt={content.coverMedia?.altText ?? content.title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 768px"
                priority
              />
            </div>
          )}
          <div className="p-6 sm:p-10">
            {content.summary && (
              <p className="text-lg font-medium leading-relaxed text-ink-900">{content.summary}</p>
            )}
            {content.body && (
              <div className="mt-6 space-y-4 whitespace-pre-line border-t border-border pt-6 leading-relaxed text-ink-secondary">
                {content.body}
              </div>
            )}
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <h2 className="font-display text-2xl font-semibold text-ink-900">{t.lists.detail.related}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item, i) => (
              <Reveal key={item.id} delay={i * 90}>
                <ContentCard
                  type={item.type}
                  title={item.title}
                  slug={item.slug}
                  summary={item.summary}
                  basePath="/affiches"
                  imageUrl={item.coverMedia ? mediaPublicUrl(item.coverMedia.storageKey) : null}
                  imageAlt={item.coverMedia?.altText}
                />
              </Reveal>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
