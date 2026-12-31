import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { CalendarDays, FolderOpen } from "lucide-react";
import { getPublishedContentBySlug, getPublishedContents } from "@/lib/content";
import { Badge } from "@/components/ui/badge";
import { ContentCard } from "@/components/shared/content-card";
import { PageHero } from "@/components/shared/page-hero";
import { Reveal } from "@/components/shared/reveal";
import { ShareButtons } from "@/components/shared/share-buttons";
import { getI18n } from "@/lib/i18n";
import { mediaPublicUrl } from "@/lib/storage";
import { formatDateFR } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const content = await getPublishedContentBySlug(slug);
  if (!content || content.type !== "ANNONCE") return { title: "Annonce introuvable" };
  return {
    title: content.title,
    description: content.summary ?? undefined,
  };
}

export default async function AnnonceDetailPage({ params }: Props) {
  const { slug } = await params;
  const [{ lang, t }, content] = await Promise.all([
    getI18n(),
    getPublishedContentBySlug(slug),
  ]);
  if (!content || content.type !== "ANNONCE") notFound();

  const related = (await getPublishedContents({ type: "ANNONCE", take: 4 }))
    .filter((c) => c.slug !== slug)
    .slice(0, 3);

  const coverUrl = content.coverMedia ? mediaPublicUrl(content.coverMedia.storageKey) : null;

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.AUTH_URL ??
    "http://localhost:3000"
  ).replace(/\/$/, "");
  const pageUrl = `${siteUrl}/annonces/${slug}`;

  return (
    <article>
      <PageHero
        title={content.title}
        listen
        listenText={[content.title, content.summary].filter(Boolean).join(". ")}
        image={coverUrl ?? "/images/annonce-lumiere.jpg"}
        imageClassName={coverUrl ? "opacity-45" : undefined}
        crumbs={[
          { label: t.nav.accueil, href: "/" },
          { label: t.lists.annonces.title, href: "/annonces" },
        ]}
      >
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="gold">{lang === "en" ? "News" : "Annonce"}</Badge>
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
        <div className="rounded-[1.75rem] border border-border bg-surface p-6 shadow-premium sm:p-10">
          {content.summary && (
            <p className="text-lg font-medium leading-relaxed text-ink-900">{content.summary}</p>
          )}
          {content.body && (
            <div className="mt-6 space-y-4 whitespace-pre-line border-t border-border pt-6 leading-relaxed text-ink-secondary">
              {content.body}
            </div>
          )}
          {!content.summary && !content.body && (
            <p className="text-ink-secondary">{t.lists.detail.nonTrouveDesc}</p>
          )}
          <div className="mt-8 border-t border-border pt-6">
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
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <h2 className="font-display text-2xl font-semibold text-ink-900">{t.lists.detail.related}</h2>
          <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item, i) => (
              <Reveal key={item.id} delay={i * 90}>
                <ContentCard
                  type={item.type}
                  title={item.title}
                  slug={item.slug}
                  summary={item.summary}
                  basePath="/annonces"
                  meta={item.publishedAt ? formatDateFR(item.publishedAt) : undefined}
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
